import { ApiError } from "@/lib/api/errors";

interface RateLimitBucket {
  count: number;
  expiresAt: number;
}

export interface RateLimitOptions {
  identifier?: string;
  limit: number;
  namespace: string;
  windowMs: number;
}

export interface RateLimitResult {
  limit: number;
  remaining: number;
  resetAt: number;
}

interface RateLimitGlobal {
  memoravoiceRateLimitBuckets?: Map<string, RateLimitBucket>;
}

const rateLimitGlobal = globalThis as typeof globalThis & RateLimitGlobal;
const buckets =
  rateLimitGlobal.memoravoiceRateLimitBuckets ??
  new Map<string, RateLimitBucket>();

rateLimitGlobal.memoravoiceRateLimitBuckets = buckets;

function requestIdentifier(request: Request) {
  const forwarded =
    request.headers.get("x-vercel-forwarded-for") ??
    request.headers.get("x-forwarded-for");

  return forwarded?.split(",")[0]?.trim() || "unidentified";
}

function removeExpiredBuckets(now: number) {
  if (buckets.size < 1_000) {
    return;
  }

  for (const [key, bucket] of buckets) {
    if (bucket.expiresAt <= now) {
      buckets.delete(key);
    }
  }
}

/**
 * ==> this local limiter keeps development and single-instance deployments safe from accidental bursts
 * ==> serverless instances do not share this map, so production should also enable the host or a shared-store limiter
 */
export function checkRateLimit(
  request: Request,
  options: RateLimitOptions,
): RateLimitResult {
  const now = Date.now();
  const identifier = options.identifier ?? requestIdentifier(request);
  const key = `${options.namespace}:${identifier}`;
  const existing = buckets.get(key);
  const bucket =
    existing && existing.expiresAt > now
      ? existing
      : { count: 0, expiresAt: now + options.windowMs };

  bucket.count += 1;
  buckets.set(key, bucket);
  removeExpiredBuckets(now);

  if (bucket.count > options.limit) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((bucket.expiresAt - now) / 1_000),
    );

    throw new ApiError(
      429,
      "RATE_LIMITED",
      `Too many requests. Try again in ${retryAfterSeconds} seconds.`,
      {
        limit: options.limit,
        resetAt: bucket.expiresAt,
        retryAfterSeconds,
      },
    );
  }

  return {
    limit: options.limit,
    remaining: Math.max(0, options.limit - bucket.count),
    resetAt: bucket.expiresAt,
  };
}

export function getAiRateLimitOptions(namespace: string, identifier?: string) {
  const parsedLimit = Number(process.env.AI_RATE_LIMIT_MAX ?? 10);
  const parsedWindow = Number(process.env.AI_RATE_LIMIT_WINDOW_MS ?? 60_000);

  return {
    identifier,
    limit:
      Number.isInteger(parsedLimit) && parsedLimit > 0 ? parsedLimit : 10,
    namespace,
    windowMs:
      Number.isInteger(parsedWindow) && parsedWindow >= 1_000
        ? parsedWindow
        : 60_000,
  } satisfies RateLimitOptions;
}

export function rateLimitHeaders(result: RateLimitResult) {
  return {
    "RateLimit-Limit": String(result.limit),
    "RateLimit-Remaining": String(result.remaining),
    "RateLimit-Reset": String(Math.ceil(result.resetAt / 1_000)),
  };
}
