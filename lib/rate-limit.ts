import "server-only";

import Redis from "ioredis";
import { isProduction, optionalEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

/**
 * Fixed-window rate limiting with bounded Redis timeouts and circuit-breaker
 * fallback to in-process memory buckets.
 *
 * Backed by Redis so limits hold across multiple app containers. When Redis is
 * unconfigured, stalled, or unreachable, requests fail over within <= 1s to
 * `memoryLimit()` for a 30s cooldown window instead of stalling for ioredis's
 * 10s default connectTimeout or disabling rate limiting altogether.
 */

export const REDIS_TIMEOUT_MS = 1_000;
export const REDIS_CIRCUIT_COOLDOWN_MS = 30_000;

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  /** Unix ms at which the current window resets. */
  resetAt: number;
}

export interface RateLimitOptions {
  /** Identifies the caller: user id, hashed IP, or a site id. */
  identifier: string;
  /** Logical bucket, e.g. "track" or "upload". Combined with the identifier. */
  bucket: string;
  /** Max requests permitted per window. */
  limit: number;
  /** Window length in seconds. */
  windowSeconds: number;
}

let redis: Redis | null = null;
let redisMissingLogged = false;
let redisCooldownUntil = 0;

function tripCircuitBreaker(reason: string) {
  redisCooldownUntil = Date.now() + REDIS_CIRCUIT_COOLDOWN_MS;
  logger.warn("redis rate limit circuit opened, falling back to memory", {
    detail: reason,
    cooldownMs: REDIS_CIRCUIT_COOLDOWN_MS,
  });
}

function getRedis(): Redis | null {
  if (Date.now() < redisCooldownUntil) return null;

  if (redis) {
    if (redis.status === "end") {
      redis = null;
    } else {
      return redis;
    }
  }

  const url = optionalEnv().REDIS_URL;
  if (!url) {
    if (isProduction() && !redisMissingLogged) {
      redisMissingLogged = true;
      logger.error("rate limit backend missing", {
        detail: "REDIS_URL is not set. Rate limiting is in-memory and per-process.",
      });
    }
    return null;
  }

  const client = new Redis(url, {
    connectTimeout: REDIS_TIMEOUT_MS,
    commandTimeout: REDIS_TIMEOUT_MS,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    lazyConnect: true,
    retryStrategy: () => null,
  });
  client.on("error", (error) => {
    tripCircuitBreaker(error.message);
  });
  redis = client;
  return redis;
}

const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

function memoryLimit(options: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const windowMs = options.windowSeconds * 1000;
  const key = `${options.bucket}:${options.identifier}`;
  const existing = memoryBuckets.get(key);

  // Opportunistic cleanup so the map does not grow without bound.
  if (memoryBuckets.size > 10_000) {
    for (const [k, v] of memoryBuckets) {
      if (v.resetAt <= now) memoryBuckets.delete(k);
    }
  }

  if (!existing || existing.resetAt <= now) {
    const entry = { count: 1, resetAt: now + windowMs };
    memoryBuckets.set(key, entry);
    return {
      success: true,
      limit: options.limit,
      remaining: options.limit - 1,
      resetAt: entry.resetAt,
    };
  }

  existing.count += 1;
  return {
    success: existing.count <= options.limit,
    limit: options.limit,
    remaining: Math.max(0, options.limit - existing.count),
    resetAt: existing.resetAt,
  };
}

async function execWithTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`Redis rate limit timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer !== undefined) clearTimeout(timer);
  });
}

export async function rateLimitWithClient(
  options: RateLimitOptions,
  client: Pick<Redis, "multi"> | null,
  timeoutMs: number = REDIS_TIMEOUT_MS
): Promise<RateLimitResult> {
  if (!client || Date.now() < redisCooldownUntil) {
    return memoryLimit(options);
  }

  const window = Math.floor(Date.now() / (options.windowSeconds * 1000));
  const key = `rl:${options.bucket}:${options.identifier}:${window}`;
  const resetAt = (window + 1) * options.windowSeconds * 1000;

  try {
    const pipeline = client.multi();
    pipeline.incr(key);
    pipeline.expire(key, options.windowSeconds);
    const results = await execWithTimeout(pipeline.exec(), timeoutMs);

    const firstError = results?.[0]?.[0];
    if (firstError) {
      throw firstError instanceof Error
        ? firstError
        : new Error(String(firstError));
    }

    const count = Number(results?.[0]?.[1] ?? 1);

    return {
      success: count <= options.limit,
      limit: options.limit,
      remaining: Math.max(0, options.limit - count),
      resetAt,
    };
  } catch (error) {
    tripCircuitBreaker(error instanceof Error ? error.message : String(error));
    return memoryLimit(options);
  }
}

export async function rateLimit(
  options: RateLimitOptions
): Promise<RateLimitResult> {
  return rateLimitWithClient(options, getRedis());
}

/** Standard rate-limit headers for a response. */
export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };
}

/** Test-only helper to clear circuit-breaker and memory bucket state. */
export function _resetRateLimitStateForTests() {
  redis = null;
  redisMissingLogged = false;
  redisCooldownUntil = 0;
  memoryBuckets.clear();
}
