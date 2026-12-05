#!/usr/bin/env bash
# ==============================================================================
# ShipSprint Production Deployment Script for AWS EC2
# ==============================================================================
# Pinned-image deployment with ordered rollout, pre-flight validation, and
# whole-stack rollback.
#
# Rollout order is explicit and fail-closed:
#   1. redis  — rate-limit backend; nothing else starts until it is healthy.
#   2. app    — the new image; verified through /api/health inside the container.
#   3. caddy  — recreated last, only after the app is healthy, with the new
#               Caddyfile validated by the production image first.
#
# Any failure restores the last known-good compose file, Caddyfile, and images
# and brings the whole edge back in the same order. A failed service can never
# leave Caddy in `Created` while the old container has already been removed.
#
# Every run deploys the image built for the exact commit being deployed
# (`ghcr.io/...:sha-<full-sha>`), records the running images, and keeps a
# `.deploy-state/` snapshot of the last successful stack for rollback. There is
# a brief restart while containers are replaced; this is not blue-green.
#
# Usage:
#   ./scripts/deploy.sh
#   FORCE_CLEAN=true ./scripts/deploy.sh
#
# Environment variables:
#   DEPLOY_DIR       - Target directory on EC2 (default: current directory or ~/shipsprint)
#   TARGET_SHA       - Commit to deploy; its image must be sha-<TARGET_SHA> (default: origin/main)
#   PREV_SHA         - Commit that was deployed before this run (CI sets it before checkout)
#   IMAGE_TAG        - Image tag to deploy (default: sha-<full git sha>)
#   FORCE_CLEAN      - If "true", rebuilds Docker images with --no-cache
#   MAX_WAIT_SEC     - Maximum seconds to wait for a service to become healthy (default: 120)
#   EDGE_WAIT_SEC    - Maximum seconds to wait for Caddy to serve HTTPS (default: 90)
# ==============================================================================

set -euo pipefail

# ANSI color codes for rich GitHub Actions & terminal logging
BOLD='\033[1m'
RED='\033[31m'
GREEN='\033[32m'
YELLOW='\033[33m'
BLUE='\033[34m'
CYAN='\033[36m'
NC='\033[0m' # No Color

log_info() {
  echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
  echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warn() {
  echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
  echo -e "${RED}[ERROR]${NC} $1" >&2
}

echo ""
echo "================================================================================"
echo -e "${BOLD}Starting ShipSprint Production Deployment on EC2${NC}"
echo "Timestamp: $(date -u +"%Y-%m-%dT%H:%M:%SZ")"
echo "================================================================================"

# ------------------------------------------------------------------------------
# 1. Directory & Environment Resolution
# ------------------------------------------------------------------------------
TARGET_DIR="${DEPLOY_DIR:-$(pwd)}"
if [ ! -f "${TARGET_DIR}/docker-compose.yml" ]; then
  if [ -f "$HOME/shipsprint/docker-compose.yml" ]; then
    TARGET_DIR="$HOME/shipsprint"
  elif [ -f "/home/ubuntu/shipsprint/docker-compose.yml" ]; then
    TARGET_DIR="/home/ubuntu/shipsprint"
  else
    log_error "Could not find docker-compose.yml in ${TARGET_DIR}, ~/shipsprint, or /home/ubuntu/shipsprint."
    exit 1
  fi
fi

cd "$TARGET_DIR"
log_info "Working directory: $(pwd)"

# Capture the commit that was actually deployed before this run changes the
# checkout. CI passes PREV_SHA explicitly because it checks out TARGET_SHA
# before invoking this script; a manual run resolves it here.
PREV_SHA="${PREV_SHA:-$(git rev-parse HEAD 2>/dev/null || true)}"

# Last known-good stack snapshot, written only after a fully verified deploy.
# It survives failed deploys and is the primary rollback source: the git
# checkout may already be sitting on a commit that never served traffic.
GOOD_STATE_DIR="${TARGET_DIR}/.deploy-state"
GOOD_APP_IMAGE=""
GOOD_CADDY_IMAGE_ID=""
GOOD_REDIS_IMAGE_ID=""
GOOD_COMMIT=""
if [ -f "${GOOD_STATE_DIR}/manifest.env" ]; then
  GOOD_APP_IMAGE="$(sed -n 's/^GOOD_APP_IMAGE=//p' "${GOOD_STATE_DIR}/manifest.env" | head -1)"
  GOOD_CADDY_IMAGE_ID="$(sed -n 's/^GOOD_CADDY_IMAGE_ID=//p' "${GOOD_STATE_DIR}/manifest.env" | head -1)"
  GOOD_REDIS_IMAGE_ID="$(sed -n 's/^GOOD_REDIS_IMAGE_ID=//p' "${GOOD_STATE_DIR}/manifest.env" | head -1)"
  GOOD_COMMIT="$(sed -n 's/^GOOD_COMMIT=//p' "${GOOD_STATE_DIR}/manifest.env" | head -1)"
fi

ROOT_DOMAIN_VALUE="$(sed -n 's/^ROOT_DOMAIN=//p' .env 2>/dev/null | tail -1 | tr -d '\r' | tr -d '"' | tr -d "'")"
ROOT_DOMAIN_VALUE="${ROOT_DOMAIN_VALUE:-shipsprint.site}"

# ------------------------------------------------------------------------------
# 2. Tooling Pre-flight Checks
# ------------------------------------------------------------------------------
if ! command -v docker >/dev/null 2>&1; then
  log_error "Docker is not installed or not in PATH."
  exit 1
fi

if docker compose version >/dev/null 2>&1; then
  COMPOSE_CMD="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
  COMPOSE_CMD="docker-compose"
else
  log_error "Neither 'docker compose' (v2) nor 'docker-compose' (v1) was found."
  exit 1
fi
log_info "Using Docker Compose: $($COMPOSE_CMD version | tr -d '\n')"

# ------------------------------------------------------------------------------
# 3. Production Environment File Verification
# ------------------------------------------------------------------------------
if [ ! -f .env ]; then
  log_error "Production environment file (.env) was not found in $(pwd)!"
  log_error "Please ensure .env is created on the EC2 host with all required keys."
  exit 1
fi

REQUIRED_ENV_VARS=(
  "ROOT_DOMAIN"
  "NEXT_PUBLIC_ROOT_DOMAIN"
  "NEXT_PUBLIC_APP_URL"
  "NEXT_PUBLIC_SUPABASE_URL"
  "NEXT_PUBLIC_SUPABASE_ANON_KEY"
  "SUPABASE_SERVICE_ROLE_KEY"
  "ACME_CONTACT_EMAIL"
  "CF_API_TOKEN"
)

MISSING_ENV=()
for key in "${REQUIRED_ENV_VARS[@]}"; do
  if ! grep -E "^[[:space:]]*${key}=" .env >/dev/null 2>&1; then
    MISSING_ENV+=("$key")
  fi
done

if [ ${#MISSING_ENV[@]} -gt 0 ]; then
  log_error "The following required variables are missing from .env:"
  for missing in "${MISSING_ENV[@]}"; do
    log_error "  - $missing"
  done
  exit 1
fi
log_success "Production .env verified with all required environment keys."

# ------------------------------------------------------------------------------
# 4. Safe Git Synchronization
# ------------------------------------------------------------------------------
if [ -d .git ]; then
  log_info "Synchronizing git workspace to the deployed commit..."
  PREV_COMMIT=$(git rev-parse --short HEAD 2>/dev/null || echo "unknown")
  git fetch origin main --quiet

  # CI passes the exact commit whose image it built. Falling back to
  # origin/main is only for a manual run: using it under CI would race a later
  # push and try to pull an image that does not exist for that commit.
  DEPLOY_REF="${TARGET_SHA:-origin/main}"
  if ! git rev-parse --verify --quiet "${DEPLOY_REF}^{commit}" >/dev/null; then
    log_error "Commit ${DEPLOY_REF} is not present in this checkout."
    exit 1
  fi

  # Ignore filemode-only changes (e.g. `chmod +x scripts/deploy.sh`): the guard
  # protects real content edits on the server, not the executable bit.
  if [ -n "$(git -c core.fileMode=false status --porcelain --untracked-files=no)" ]; then
    log_error "Deploy checkout has local content changes; refusing to discard them."
    log_error "Commit, stash, or reset them on the server, then redeploy."
    exit 1
  fi

  git checkout --quiet --force "$DEPLOY_REF"
  NEW_COMMIT=$(git rev-parse --short HEAD)
  COMMIT_MSG=$(git log -1 --pretty=format:'%s (%cr) <%an>')
  log_info "Active commit: $PREV_COMMIT -> $NEW_COMMIT"
  log_info "Commit details: $COMMIT_MSG"
fi

# ------------------------------------------------------------------------------
# 4b. Pinned image tag + rollback targets
# ------------------------------------------------------------------------------
APP_IMAGE_REPO="ghcr.io/jatinchaurasiya/shipsprint"

if [ -z "${IMAGE_TAG:-}" ]; then
  if [ -d .git ]; then
    # Full SHA: matches the `type=sha,format=long` tag built by deploy.yml and
    # cannot collide the way an ambiguous short SHA can.
    IMAGE_TAG="sha-$(git rev-parse HEAD)"
  else
    log_error "No git checkout and no IMAGE_TAG supplied; refusing to deploy mutable :latest."
    exit 1
  fi
fi
export IMAGE_TAG
log_info "Deploying pinned image: ${APP_IMAGE_REPO}:${IMAGE_TAG}"

# Capture the images the healthy containers are running right now. These are
# the last-resort rollback targets if no `.deploy-state` snapshot exists yet.
image_id_for() {
  local cid
  cid="$($COMPOSE_CMD ps -q "$1" 2>/dev/null || true)"
  [ -n "$cid" ] && docker inspect --format='{{.Image}}' "$cid" 2>/dev/null || true
}

PREV_APP_IMAGE_ID="$(image_id_for app)"
PREV_CADDY_IMAGE_ID="$(image_id_for caddy)"
PREV_REDIS_IMAGE_ID="$(image_id_for redis)"

if [ -n "$PREV_APP_IMAGE_ID" ]; then
  log_info "Current app image: ${PREV_APP_IMAGE_ID:0:19}..."
else
  log_warn "No running app container found; rollback will fall back to the last-good snapshot if present."
fi
if [ -n "$GOOD_COMMIT" ]; then
  log_info "Last known-good stack snapshot: ${GOOD_COMMIT:0:12} (${GOOD_APP_IMAGE:-unknown image})"
fi

MAX_WAIT_SEC="${MAX_WAIT_SEC:-120}"
EDGE_WAIT_SEC="${EDGE_WAIT_SEC:-90}"
POLL_INTERVAL=4

# Rollback bookkeeping. STACK_TOUCHED flips only when the first container is
# recreated, so a pre-flight failure never disturbs a serving stack. The EXIT
# trap catches any unexpected `set -e` abort after that point and restores the
# whole edge; explicit failure paths mark ROLLBACK_DONE so it runs only once.
STACK_TOUCHED=false
ROLLBACK_DONE=false
DEPLOY_COMPLETE=false

on_exit() {
  local rc=$?
  if [ "$rc" -ne 0 ] && [ "$STACK_TOUCHED" = true ] \
    && [ "$ROLLBACK_DONE" != true ] && [ "$DEPLOY_COMPLETE" != true ]; then
    ROLLBACK_DONE=true
    log_error "Unexpected failure after the stack was touched; restoring the previous stack..."
    rollback_stack "unexpected failure (exit $rc)" || true
  fi
  exit "$rc"
}
trap on_exit EXIT

# ------------------------------------------------------------------------------
# 4c. Validation helpers (no containers are touched here)
# ------------------------------------------------------------------------------
validate_compose() {
  log_info "Validating docker-compose configuration..."
  if ! $COMPOSE_CMD config -q; then
    log_error "docker-compose configuration is invalid; refusing to deploy."
    return 1
  fi
}

validate_caddyfile() {
  log_info "Validating infra/Caddyfile with the production Caddy image..."
  if ! docker run --rm --network none --env-file .env \
    -v "$(pwd)/infra/Caddyfile:/etc/caddy/Caddyfile:ro" \
    --entrypoint caddy shipsprint-caddy:latest \
    validate --config /etc/caddy/Caddyfile --adapter caddyfile; then
    log_error "Caddyfile validation failed; the running edge was not touched."
    return 1
  fi
  log_success "Caddyfile is valid for the production image."
}

# ------------------------------------------------------------------------------
# 5. Health & edge verification
# ------------------------------------------------------------------------------
wait_for_service_health() {
  local service="$1"
  local timeout="${2:-$MAX_WAIT_SEC}"
  local elapsed=0 cid status health
  while [ "$elapsed" -lt "$timeout" ]; do
    cid="$($COMPOSE_CMD ps -q "$service" 2>/dev/null || true)"

    if [ -n "$cid" ]; then
      status="$(docker inspect --format='{{.State.Status}}' "$cid" 2>/dev/null || echo unknown)"
      health="$(docker inspect --format='{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$cid" 2>/dev/null || echo none)"

      case "$status" in
        exited|dead|restarting)
          log_error "Service '$service' is $status before becoming healthy."
          return 1
          ;;
      esac

      if [ "$health" = "healthy" ] || { [ "$health" = "none" ] && [ "$status" = "running" ]; }; then
        log_success "Service '$service' is healthy (status: $status, health: $health)."
        return 0
      fi

      log_info "Service '$service' warming up (status: $status, health: $health, elapsed: ${elapsed}s)..."
    else
      log_info "Awaiting service '$service' container initialization (elapsed: ${elapsed}s)..."
    fi

    sleep "$POLL_INTERVAL"
    elapsed=$((elapsed + POLL_INTERVAL))
  done

  log_error "Service '$service' did not become healthy within ${timeout}s."
  return 1
}

wait_for_app_health() {
  local elapsed=0
  local cid status health
  while [ "$elapsed" -lt "$MAX_WAIT_SEC" ]; do
    cid="$($COMPOSE_CMD ps -q app 2>/dev/null || true)"

    if [ -n "$cid" ]; then
      status="$(docker inspect --format='{{.State.Status}}' "$cid" 2>/dev/null || echo unknown)"
      health="$(docker inspect --format='{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$cid" 2>/dev/null || echo none)"

      if [ "$status" = "exited" ] || [ "$status" = "dead" ] || [ "$status" = "restarting" ]; then
        log_error "App container terminated prematurely with status: $status"
        return 1
      fi

      # Probe /api/health directly inside the container.
      if $COMPOSE_CMD exec -T app node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" 2>/dev/null; then
        log_success "App health check endpoint (/api/health) responded HTTP 200 OK!"
        return 0
      fi

      log_info "Service 'app' warming up (status: $status, health: $health, elapsed: ${elapsed}s)..."
    else
      log_info "Awaiting service 'app' container initialization (elapsed: ${elapsed}s)..."
    fi

    sleep "$POLL_INTERVAL"
    elapsed=$((elapsed + POLL_INTERVAL))
  done

  log_error "Deployment timed out after ${MAX_WAIT_SEC}s! Service 'app' failed to become healthy."
  return 1
}

wait_for_edge() {
  local timeout="${1:-$EDGE_WAIT_SEC}"
  local elapsed=0 cid status https_code http_code
  while [ "$elapsed" -lt "$timeout" ]; do
    cid="$($COMPOSE_CMD ps -q caddy 2>/dev/null || true)"

    if [ -n "$cid" ]; then
      status="$(docker inspect --format='{{.State.Status}}' "$cid" 2>/dev/null || echo unknown)"
      if [ "$status" != "running" ]; then
        log_error "Caddy is '$status' instead of running; the edge is not serving."
        return 1
      fi

      # Real request through the published port and the TLS certificate, with
      # SNI pinned to localhost so this does not depend on public DNS.
      https_code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 8 \
        --resolve "${ROOT_DOMAIN_VALUE}:443:127.0.0.1" \
        "https://${ROOT_DOMAIN_VALUE}/api/health" 2>/dev/null || echo 000)"
      http_code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 8 \
        -H "Host: ${ROOT_DOMAIN_VALUE}" "http://127.0.0.1/api/health" 2>/dev/null || echo 000)"

      if [ "$https_code" = "200" ] && { [ "$http_code" = "308" ] || [ "$http_code" = "301" ] || [ "$http_code" = "302" ]; }; then
        log_success "Caddy edge verified locally: HTTPS ${https_code}, HTTP redirect ${http_code}."
        return 0
      fi

      log_info "Caddy warming up (status: $status, https: $https_code, http: $http_code, elapsed: ${elapsed}s)..."
    else
      log_info "Awaiting Caddy container initialization (elapsed: ${elapsed}s)..."
    fi

    sleep "$POLL_INTERVAL"
    elapsed=$((elapsed + POLL_INTERVAL))
  done

  log_error "Caddy did not serve a healthy edge within ${timeout}s."
  return 1
}

# ------------------------------------------------------------------------------
# 6. Whole-stack rollback
# ------------------------------------------------------------------------------
rollback_stack() {
  local reason="$1"
  local rc=0

  log_warn "Deployment failed (${reason}); rolling the whole stack back to the last known-good state..."

  # 1. Restore the tracked compose file and Caddyfile by checking out the last
  #    known-good commit. A checkout (rather than copying files over the failed
  #    checkout) keeps the tree clean for the next deploy's dirty-tree guard.
  #    Fall back to the previous commit, then to the raw snapshot.
  local config_restored=false
  if [ -n "$GOOD_COMMIT" ] \
    && git rev-parse --verify --quiet "${GOOD_COMMIT}^{commit}" >/dev/null 2>&1; then
    if git checkout --quiet --force "$GOOD_COMMIT"; then
      log_info "Restored tracked config from last known-good commit ${GOOD_COMMIT:0:12}."
      config_restored=true
    fi
  fi

  if [ "$config_restored" = false ] && [ -n "$PREV_SHA" ] \
    && git rev-parse --verify --quiet "${PREV_SHA}^{commit}" >/dev/null 2>&1; then
    if git checkout --quiet --force "$PREV_SHA"; then
      log_info "Restored tracked config from previous commit ${PREV_SHA:0:12}."
      config_restored=true
    fi
  fi

  if [ "$config_restored" = false ]; then
    if [ -f "${GOOD_STATE_DIR}/docker-compose.yml" ]; then
      cp "${GOOD_STATE_DIR}/docker-compose.yml" docker-compose.yml
    fi
    if [ -f "${GOOD_STATE_DIR}/Caddyfile" ]; then
      cp "${GOOD_STATE_DIR}/Caddyfile" infra/Caddyfile
    fi
    log_warn "Restored raw snapshot files; the checkout is now dirty and must be reset before the next deploy."
  fi

  # 2. Restore the exact previous images. Tagging keeps them alive through
  #    `docker image prune` and lets compose resolve the mutable local tags.
  local rollback_app_source="${GOOD_APP_IMAGE:-$PREV_APP_IMAGE_ID}"
  local rollback_caddy_source="${GOOD_CADDY_IMAGE_ID:-$PREV_CADDY_IMAGE_ID}"
  local rollback_redis_source="${GOOD_REDIS_IMAGE_ID:-$PREV_REDIS_IMAGE_ID}"
  local have_app=false have_caddy=false have_redis=false

  if [ -n "$rollback_redis_source" ] && docker image inspect "$rollback_redis_source" >/dev/null 2>&1; then
    if docker tag "$rollback_redis_source" redis:7-alpine; then have_redis=true; fi
  fi
  if [ "$have_redis" = false ]; then
    log_warn "No previous Redis image available; leaving Redis as-is."
  fi

  if [ -n "$rollback_app_source" ] && docker image inspect "$rollback_app_source" >/dev/null 2>&1; then
    if docker tag "$rollback_app_source" "${APP_IMAGE_REPO}:rollback"; then have_app=true; fi
  fi
  if [ "$have_app" = false ]; then
    log_warn "No previous app image available; leaving the app as-is."
  fi

  if [ -n "$rollback_caddy_source" ] && docker image inspect "$rollback_caddy_source" >/dev/null 2>&1; then
    if docker tag "$rollback_caddy_source" shipsprint-caddy:latest; then have_caddy=true; fi
  fi
  if [ "$have_caddy" = false ]; then
    log_warn "No previous Caddy image available; leaving the edge config as-is."
  fi

  # 3. Bring the edge back in dependency order. Every step is best-effort so a
  #    single failure does not stop the remaining recovery work.
  if [ "$have_redis" = true ]; then
    log_info "Rollback: recreating Redis..."
    $COMPOSE_CMD up -d --no-deps --force-recreate redis || rc=1
    wait_for_service_health redis || rc=1
  fi

  if [ "$have_app" = true ]; then
    log_info "Rollback: recreating the app..."
    IMAGE_TAG=rollback $COMPOSE_CMD up -d --no-deps --force-recreate app || rc=1
    wait_for_app_health || rc=1
  fi

  if [ "$have_caddy" = true ]; then
    log_info "Rollback: recreating Caddy..."
    $COMPOSE_CMD up -d --no-deps --force-recreate caddy || rc=1
    wait_for_edge || rc=1
  fi

  if [ "$rc" -eq 0 ]; then
    log_success "Rollback restored the previous stack; the edge is serving again."
  else
    log_error "Rollback completed with errors. Manual intervention required."
  fi
  return "$rc"
}

fail_deploy() {
  local reason="$1"
  ROLLBACK_DONE=true
  rollback_stack "$reason" || true
  exit 1
}

# ------------------------------------------------------------------------------
# 7. Pull/build the new images and validate the new configuration
# ------------------------------------------------------------------------------
validate_compose || exit 1
START_TIME=$(date +%s)
log_info "Pulling production images from GitHub Container Registry (ghcr.io)..."

PULL_SUCCESS=false
if [ "${FORCE_CLEAN:-false}" != "true" ]; then
  if $COMPOSE_CMD pull app redis; then
    log_success "Successfully pulled pre-built production container images."
    PULL_SUCCESS=true
  else
    log_warn "Failed to pull pre-built app image from registry. Falling back to local build."
  fi
fi

BUILD_ARGS=()
if [ "${FORCE_CLEAN:-false}" = "true" ]; then
  log_warn "FORCE_CLEAN=true detected. Building with --no-cache..."
  BUILD_ARGS+=("--no-cache")
fi

log_info "Building the Caddy image with the Cloudflare DNS-01 plugin..."
if ! $COMPOSE_CMD build "${BUILD_ARGS[@]}" caddy; then
  log_error "Caddy image build failed; the running stack was not touched."
  exit 1
fi

if [ "$PULL_SUCCESS" = false ]; then
  log_info "Building the app image locally..."
  if ! $COMPOSE_CMD build "${BUILD_ARGS[@]}" app; then
    log_error "App image build failed; the running stack was not touched."
    exit 1
  fi
  if ! docker image inspect redis:7-alpine >/dev/null 2>&1; then
    if ! $COMPOSE_CMD pull redis; then
      log_error "Redis image is unavailable; the running stack was not touched."
      exit 1
    fi
  fi
fi

validate_caddyfile || exit 1

# ------------------------------------------------------------------------------
# 8. Ordered rollout: redis -> app -> caddy
# ------------------------------------------------------------------------------
STACK_TOUCHED=true

log_info "Starting Redis (rate limiter) first..."
if ! $COMPOSE_CMD up -d --no-deps redis; then
  log_error "docker compose up failed for Redis."
  fail_deploy "redis failed to start"
fi
if ! wait_for_service_health redis; then
  log_error "=== Redis Logs ==="
  $COMPOSE_CMD logs --tail=100 redis || true
  fail_deploy "redis unhealthy"
fi

log_info "Starting the app with image ${APP_IMAGE_REPO}:${IMAGE_TAG}..."
if ! $COMPOSE_CMD up -d --no-deps app; then
  log_error "docker compose up failed for the app."
  log_error "=== App Logs ==="
  $COMPOSE_CMD logs --tail=100 app || true
  fail_deploy "app failed to start"
fi
if ! wait_for_app_health; then
  log_error "=== App Logs ==="
  $COMPOSE_CMD logs --tail=120 app || true
  log_error "=== Redis Logs ==="
  $COMPOSE_CMD logs --tail=50 redis || true
  fail_deploy "app unhealthy"
fi

# Caddy is recreated unconditionally: a Caddyfile change is a bind-mounted file
# change, which compose does not treat as a service-config change, so without
# --force-recreate a new Caddyfile would never be loaded. The app is already
# healthy, so the restart is brief.
log_info "Starting Caddy last (new Caddyfile validated)..."
if ! $COMPOSE_CMD up -d --no-deps --force-recreate caddy; then
  log_error "docker compose up failed for Caddy."
  log_error "=== Caddy Logs ==="
  $COMPOSE_CMD logs --tail=120 caddy || true
  fail_deploy "caddy failed to start"
fi
if ! wait_for_edge; then
  log_error "=== Caddy Logs ==="
  $COMPOSE_CMD logs --tail=120 caddy || true
  log_error "=== App Logs ==="
  $COMPOSE_CMD logs --tail=60 app || true
  fail_deploy "edge unhealthy"
fi

# ------------------------------------------------------------------------------
# 9. Persist the fully verified stack as the next rollback baseline
# ------------------------------------------------------------------------------
NEW_APP_IMAGE_ID="$(image_id_for app)"
NEW_CADDY_IMAGE_ID="$(image_id_for caddy)"
NEW_REDIS_IMAGE_ID="$(image_id_for redis)"
NEW_COMMIT="$(git rev-parse HEAD 2>/dev/null || echo unknown)"

save_good_state() {
  local tmp_dir
  tmp_dir="$(mktemp -d "${TARGET_DIR}/.deploy-state.tmp.XXXXXX")"
  cp docker-compose.yml "${tmp_dir}/docker-compose.yml"
  cp infra/Caddyfile "${tmp_dir}/Caddyfile"
  {
    echo "GOOD_COMMIT=${NEW_COMMIT}"
    echo "GOOD_APP_IMAGE=${NEW_APP_IMAGE_ID:-${APP_IMAGE_REPO}:${IMAGE_TAG}}"
    echo "GOOD_CADDY_IMAGE_ID=${NEW_CADDY_IMAGE_ID}"
    echo "GOOD_REDIS_IMAGE_ID=${NEW_REDIS_IMAGE_ID}"
    echo "GOOD_SAVED_AT=$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
  } > "${tmp_dir}/manifest.env"

  rm -rf "${GOOD_STATE_DIR}"
  mv "$tmp_dir" "$GOOD_STATE_DIR"
}

if save_good_state; then
  log_success "Saved last known-good stack snapshot (${NEW_COMMIT:0:12}) to .deploy-state/."
else
  log_warn "Could not save the last known-good stack snapshot; rollback will use the running images."
fi
DEPLOY_COMPLETE=true

# ------------------------------------------------------------------------------
# 10. Disk Space Maintenance & Image Pruning
# ------------------------------------------------------------------------------
log_info "Pruning dangling Docker images to preserve EC2 disk space..."
# Tagged rollback targets (last-good + previous) are not dangling and survive.
docker image prune -f >/dev/null 2>&1 || true

# ------------------------------------------------------------------------------
# 11. Deployment Summary
# ------------------------------------------------------------------------------
END_TIME=$(date +%s)
TOTAL_TIME=$((END_TIME - START_TIME))

echo ""
echo "================================================================================"
log_success "DEPLOYMENT COMPLETED SUCCESSFULLY IN ${TOTAL_TIME} SECONDS"
echo "================================================================================"
$COMPOSE_CMD ps
echo "================================================================================"
