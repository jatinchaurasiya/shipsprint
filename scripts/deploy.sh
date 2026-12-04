#!/usr/bin/env bash
# ==============================================================================
# ShipSprint Production Deployment Script for AWS EC2
# ==============================================================================
# Pinned-image deployment with health verification and automatic rollback.
#
# Every run deploys the image built for the exact commit being deployed
# (`ghcr.io/...:sha-<full-sha>`), records the image currently running, and
# restores it if the new container fails its health check. There is a brief
# restart while containers are replaced; this is not blue-green/zero-downtime.
#
# Usage:
#   ./scripts/deploy.sh
#   FORCE_CLEAN=true ./scripts/deploy.sh
#
# Environment variables:
#   DEPLOY_DIR   - Target directory on EC2 (default: current directory or ~/shipsprint)
#   TARGET_SHA   - Commit to deploy; its image must be sha-<TARGET_SHA> (default: origin/main)
#   IMAGE_TAG    - Image tag to deploy (default: sha-<full git sha>)
#   FORCE_CLEAN  - If "true", rebuilds Docker images with --no-cache
#   MAX_WAIT_SEC - Maximum seconds to wait for containers to become healthy (default: 120)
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
# 4b. Pinned image tag + rollback target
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

# Capture the image the healthy container is currently running. This is the
# rollback target if the new image fails its health check.
PREV_APP_CID="$($COMPOSE_CMD ps -q app 2>/dev/null || true)"
PREV_APP_IMAGE_ID=""
PREV_APP_IMAGE_NAME=""
if [ -n "$PREV_APP_CID" ]; then
  PREV_APP_IMAGE_ID="$(docker inspect --format='{{.Image}}' "$PREV_APP_CID" 2>/dev/null || true)"
  PREV_APP_IMAGE_NAME="$(docker inspect --format='{{.Config.Image}}' "$PREV_APP_CID" 2>/dev/null || true)"
fi
if [ -n "$PREV_APP_IMAGE_ID" ]; then
  log_info "Current app image: ${PREV_APP_IMAGE_NAME:-unknown} (${PREV_APP_IMAGE_ID:0:19}...)"
else
  log_warn "No running app container found; automatic rollback is unavailable for this deploy."
fi

MAX_WAIT_SEC="${MAX_WAIT_SEC:-120}"
POLL_INTERVAL=4

wait_for_app_health() {
  local elapsed=0
  local cid status health
  while [ "$elapsed" -lt "$MAX_WAIT_SEC" ]; do
    cid="$($COMPOSE_CMD ps -q app 2>/dev/null || true)"

    if [ -n "$cid" ]; then
      status="$(docker inspect --format='{{.State.Status}}' "$cid" 2>/dev/null || echo unknown)"
      health="$(docker inspect --format='{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$cid" 2>/dev/null || echo none)"

      if [ "$status" = "exited" ] || [ "$status" = "dead" ]; then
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

rollback_app() {
  if [ -z "$PREV_APP_IMAGE_ID" ]; then
    log_error "No previous app image is available to roll back to."
    return 1
  fi

  log_warn "Rolling back app to the previously running image (${PREV_APP_IMAGE_ID:0:19}...)..."
  if ! docker tag "$PREV_APP_IMAGE_ID" "${APP_IMAGE_REPO}:rollback"; then
    log_error "Could not tag the previous image for rollback."
    return 1
  fi

  if ! IMAGE_TAG=rollback $COMPOSE_CMD up -d --no-deps --force-recreate app; then
    log_error "docker compose up failed while rolling back."
    return 1
  fi

  if wait_for_app_health; then
    log_success "Rollback restored a healthy app container."
    return 0
  fi

  log_error "Rollback container did not become healthy."
  return 1
}

# ------------------------------------------------------------------------------
# 5. Production Image Pull & Instant Container Launch
# ------------------------------------------------------------------------------
log_info "Pulling production images from GitHub Container Registry (ghcr.io)..."
START_TIME=$(date +%s)

PULL_SUCCESS=false
if [ "${FORCE_CLEAN:-false}" != "true" ]; then
  if $COMPOSE_CMD pull app redis; then
    log_success "Successfully pulled pre-built production container images."
    log_info "Building Caddy with Cloudflare DNS-01 plugin..."
    $COMPOSE_CMD build caddy
    PULL_SUCCESS=true
  else
    log_warn "Failed to pull pre-built app image from registry. Falling back to local build."
  fi
fi

if [ "$PULL_SUCCESS" = "true" ]; then
  log_info "Launching production containers..."
  if ! $COMPOSE_CMD up -d --remove-orphans; then
    log_error "docker compose up failed!"
    log_error "=== Container Status ==="
    $COMPOSE_CMD ps || true
    log_error "=== App Logs ==="
    $COMPOSE_CMD logs --tail=100 app || true
    rollback_app || true
    exit 1
  fi
else
  BUILD_ARGS=()
  if [ "${FORCE_CLEAN:-false}" = "true" ]; then
    log_warn "FORCE_CLEAN=true detected. Building with --no-cache..."
    BUILD_ARGS+=("--no-cache")
  fi
  log_info "Building and launching containers locally..."
  if ! $COMPOSE_CMD up -d --build "${BUILD_ARGS[@]}" --remove-orphans; then
    log_error "docker compose up failed!"
    log_error "=== Container Status ==="
    $COMPOSE_CMD ps || true
    log_error "=== App Logs ==="
    $COMPOSE_CMD logs --tail=100 app || true
    rollback_app || true
    exit 1
  fi
fi

# ------------------------------------------------------------------------------
# 6. Active Health Verification + Automatic Rollback
# ------------------------------------------------------------------------------
log_info "Waiting for application and services to reach healthy status (timeout: ${MAX_WAIT_SEC}s)..."

if ! wait_for_app_health; then
  log_error "=== App Logs ==="
  $COMPOSE_CMD logs --tail=100 app || true
  log_error "=== Redis Logs ==="
  $COMPOSE_CMD logs --tail=50 redis || true
  log_error "=== Caddy Logs ==="
  $COMPOSE_CMD logs --tail=50 caddy || true

  if rollback_app; then
    log_warn "Deployment failed; the previously running image was restored. Fix the cause and redeploy."
  else
    log_error "Deployment failed AND automatic rollback failed. Manual intervention required."
  fi
  exit 1
fi

# ------------------------------------------------------------------------------
# 7. Edge & Ingress Verification
# ------------------------------------------------------------------------------
CADDY_CID=$($COMPOSE_CMD ps -q caddy 2>/dev/null || true)
if [ -n "$CADDY_CID" ]; then
  CADDY_STATUS=$(docker inspect --format='{{.State.Status}}' "$CADDY_CID" 2>/dev/null || echo "unknown")
  if [ "$CADDY_STATUS" != "running" ]; then
    log_error "Caddy reverse proxy container is not running! Status: $CADDY_STATUS"
    $COMPOSE_CMD logs --tail=50 caddy
    exit 1
  fi
  log_success "Caddy edge proxy is running and serving traffic."
fi

REDIS_CID=$($COMPOSE_CMD ps -q redis 2>/dev/null || true)
if [ -n "$REDIS_CID" ]; then
  REDIS_STATUS=$(docker inspect --format='{{.State.Status}}' "$REDIS_CID" 2>/dev/null || echo "unknown")
  if [ "$REDIS_STATUS" != "running" ]; then
    log_warn "Redis rate limiter status is: $REDIS_STATUS"
  else
    log_success "Redis rate limiter is running and healthy."
  fi
fi

# ------------------------------------------------------------------------------
# 8. Disk Space Maintenance & Image Pruning
# ------------------------------------------------------------------------------
log_info "Pruning dangling Docker images to preserve EC2 disk space..."
docker image prune -f >/dev/null 2>&1 || true

# ------------------------------------------------------------------------------
# 9. Deployment Summary
# ------------------------------------------------------------------------------
END_TIME=$(date +%s)
TOTAL_TIME=$((END_TIME - START_TIME))

echo ""
echo "================================================================================"
log_success "DEPLOYMENT COMPLETED SUCCESSFULLY IN ${TOTAL_TIME} SECONDS"
echo "================================================================================"
$COMPOSE_CMD ps
echo "================================================================================"
