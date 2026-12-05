import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * H5 regression guard — deployment safety.
 *
 * The audit found four ways production could be left broken:
 *   1. no rollback when the new container failed its health check,
 *   2. a mutable `:latest` tag that made "what is running?" unknowable,
 *   3. a `skip_tests` dispatch input that shipped with zero gates,
 *   4. `typescript.ignoreBuildErrors` that let any out-of-band build ship
 *      type-broken code.
 *
 * These are file-shape assertions on purpose: the failure mode is someone
 * re-adding the escape hatch, and no unit-level behaviour would catch that.
 */

const ROOT = process.cwd();
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

describe("H5 — no test-gate bypass", () => {
  const workflow = read(".github/workflows/deploy.yml");

  it("does not expose a skip_tests input", () => {
    expect(workflow).not.toMatch(/skip_tests/);
  });

  it("build-and-push depends on a successful verify job", () => {
    expect(workflow).toMatch(/build-and-push:[\s\S]*?needs: \[verify\]/);
  });

  it("never lets build-and-push run after a failed verify", () => {
    expect(workflow).not.toMatch(/needs\.verify\.result/);
    expect(workflow).not.toMatch(/always\(\)\s*&&\s*\(?needs\.verify/);
  });
});

describe("H5 — immutable image tags", () => {
  const workflow = read(".github/workflows/deploy.yml");
  const compose = read("docker-compose.yml");
  const script = read("scripts/deploy.sh");

  it("pushes the full commit SHA, not a short SHA or latest", () => {
    expect(workflow).toMatch(/type=sha,format=long/);
    expect(workflow).not.toMatch(/type=sha,format=short/);
    expect(workflow).not.toMatch(/type=raw,value=latest/);
  });

  it("compose accepts the pinned tag and only falls back to latest locally", () => {
    expect(compose).toMatch(
      /image:\s*ghcr\.io\/jatinchaurasiya\/shipsprint:\$\{IMAGE_TAG:-latest\}/,
    );
  });

  it("derives the same full SHA tag the workflow pushes", () => {
    expect(script).toMatch(/IMAGE_TAG="sha-\$\(git rev-parse HEAD\)"/);
    expect(script).toMatch(/export IMAGE_TAG/);
    expect(script).not.toMatch(/IMAGE_TAG="latest"/);
  });

  it("pulls after exporting the pinned tag", () => {
    const exported = script.indexOf("export IMAGE_TAG");
    const pulled = script.indexOf("pull app redis");
    expect(exported).toBeGreaterThanOrEqual(0);
    expect(pulled).toBeGreaterThan(exported);
  });

  it("checks out the exact commit the image was built from", () => {
    expect(workflow).toMatch(
      /export TARGET_SHA="\$\{\{\s*github\.sha\s*\}\}"/,
    );
    expect(script).toMatch(/DEPLOY_REF="\$\{TARGET_SHA:-origin\/main\}"/);
    expect(script).toMatch(/git checkout --quiet --force "\$DEPLOY_REF"/);
    expect(script).not.toMatch(/git reset --hard origin\/main/);
  });

  it("bootstraps the new deploy.sh before running it", () => {
    const fetch = workflow.indexOf("git fetch origin main");
    const checkout = workflow.indexOf('git checkout --quiet --force "$TARGET_SHA"');
    const run = workflow.indexOf("./scripts/deploy.sh");
    expect(fetch).toBeGreaterThanOrEqual(0);
    expect(checkout).toBeGreaterThan(fetch);
    expect(run).toBeGreaterThan(checkout);
  });

  it("records the pre-deploy commit before checking out the new one", () => {
    const prev = workflow.indexOf('export PREV_SHA="$(git rev-parse HEAD)"');
    const checkout = workflow.indexOf(
      'git checkout --quiet --force "$TARGET_SHA"',
    );
    expect(prev).toBeGreaterThanOrEqual(0);
    expect(prev).toBeLessThan(checkout);
  });

  it("refuses to silently discard local changes on the deploy checkout", () => {
    expect(script).toMatch(/refusing to discard them/);
    expect(script).toMatch(
      /git -c core\.fileMode=false status --porcelain --untracked-files=no/,
    );
  });

  it("ignores filemode-only changes so a chmod cannot abort the deploy", () => {
    // deploy.sh is committed 100644 and the workflow runs `chmod +x` before it;
    // under core.fileMode=true that dirties the tree and the dirty-guard would
    // abort every deploy. The guard must ignore the exec bit.
    expect(script).toMatch(
      /git -c core\.fileMode=false status --porcelain --untracked-files=no/,
    );
    expect(workflow).toMatch(
      /git -c core\.fileMode=false status --porcelain --untracked-files=no/,
    );
  });
});

describe("H5 — automatic rollback", () => {
  const script = read("scripts/deploy.sh");

  it("records every running image before replacing it", () => {
    expect(script).toMatch(/PREV_APP_IMAGE_ID=/);
    expect(script).toMatch(/PREV_CADDY_IMAGE_ID=/);
    expect(script).toMatch(/PREV_REDIS_IMAGE_ID=/);
    expect(script).toMatch(/docker inspect --format='\{\{\.Image\}\}'/);
  });

  it("defines health waiters and a whole-stack rollback helper", () => {
    expect(script).toMatch(/wait_for_app_health\(\)/);
    expect(script).toMatch(/wait_for_edge\(\)/);
    expect(script).toMatch(/rollback_stack\(\)/);
  });

  it("restores redis, app, and caddy from the last good images", () => {
    expect(script).toMatch(
      /docker tag "\$rollback_app_source" "\$\{APP_IMAGE_REPO\}:rollback"/,
    );
    expect(script).toMatch(
      /IMAGE_TAG=rollback \$COMPOSE_CMD up -d --no-deps --force-recreate app/,
    );
    expect(script).toMatch(/--no-deps --force-recreate redis/);
    expect(script).toMatch(/--no-deps --force-recreate caddy/);
  });

  it("brings the stack back in dependency order, edge last", () => {
    const redis = script.indexOf("Rollback: recreating Redis");
    const app = script.indexOf("Rollback: recreating the app");
    const caddy = script.indexOf("Rollback: recreating Caddy");
    expect(redis).toBeGreaterThanOrEqual(0);
    expect(app).toBeGreaterThan(redis);
    expect(caddy).toBeGreaterThan(app);
  });

  it("rolls back when the new container fails health", () => {
    expect(script).toMatch(
      /if ! wait_for_app_health; then[\s\S]*?fail_deploy "app unhealthy"/,
    );
  });

  it("rolls back on any unexpected failure after the stack is touched", () => {
    expect(script).toMatch(/trap on_exit EXIT/);
    expect(script).toMatch(/STACK_TOUCHED=true/);
    expect(script).toMatch(/rollback_stack "unexpected failure/);
  });

  it("starts services in dependency order, never a blind full-stack up", () => {
    const redis = script.indexOf("Starting Redis (rate limiter) first");
    const app = script.indexOf("Starting the app with image");
    const caddy = script.indexOf("Starting Caddy last");
    expect(redis).toBeGreaterThanOrEqual(0);
    expect(app).toBeGreaterThan(redis);
    expect(caddy).toBeGreaterThan(app);
    expect(script).not.toMatch(/COMPOSE_CMD up -d --remove-orphans/);
    expect(script).not.toMatch(/COMPOSE_CMD up -d --build/);
  });

  it("validates compose and the Caddyfile before touching the edge", () => {
    const composeCheck = script.indexOf("validate_compose || exit 1");
    const caddyCheck = script.indexOf("validate_caddyfile || exit 1");
    const firstService = script.indexOf("STACK_TOUCHED=true");
    expect(composeCheck).toBeGreaterThanOrEqual(0);
    expect(caddyCheck).toBeGreaterThanOrEqual(0);
    expect(composeCheck).toBeLessThan(firstService);
    expect(caddyCheck).toBeLessThan(firstService);
    expect(script).toMatch(/docker run --rm --network none --env-file \.env/);
  });

  it("persists the last known-good stack only after full verification", () => {
    const edge = script.indexOf("if ! wait_for_edge; then");
    const save = script.indexOf("save_good_state");
    expect(edge).toBeGreaterThanOrEqual(0);
    expect(save).toBeGreaterThan(edge);
    expect(script).toMatch(/DEPLOY_COMPLETE=true/);
  });
});

describe("H5 — type errors fail every build path", () => {
  const config = read("next.config.ts");

  it("does not ignore TypeScript build errors", () => {
    expect(config).toMatch(/ignoreBuildErrors:\s*false/);
    expect(config).not.toMatch(/ignoreBuildErrors:\s*true/);
  });
});

describe("H5 — rollback runbook is documented", () => {
  const docs = read("docs/DEPLOY.md");

  it("explains the pinned tag and automatic rollback", () => {
    expect(docs).toMatch(/full commit\s*\n?\s*SHA|sha-<full-sha>/i);
    expect(docs).toMatch(/automatically[\s\S]*rollback|rollback[\s\S]*automatically/i);
  });

  it("gives a manual rollback command", () => {
    expect(docs).toMatch(/IMAGE_TAG=sha-<full-sha> docker compose up/);
  });

  it("warns against deploying latest by hand", () => {
    expect(docs).toMatch(/never deploy `:latest`/i);
  });
});
