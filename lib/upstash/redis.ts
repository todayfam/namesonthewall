import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

let cachedRedis: Redis | null = null;
let cachedLimiter: Ratelimit | null = null;

export function getRedis(): Redis {
  if (cachedRedis) return cachedRedis;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    throw new Error(
      "UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN is not set. See .env.example.",
    );
  }
  cachedRedis = new Redis({ url, token });
  return cachedRedis;
}

// Sliding-window limit for the /api/search endpoint. Tune as needed.
export function getSearchRatelimit(): Ratelimit {
  if (cachedLimiter) return cachedLimiter;
  cachedLimiter = new Ratelimit({
    redis: getRedis(),
    limiter: Ratelimit.slidingWindow(20, "1 m"),
    prefix: "rl:search",
  });
  return cachedLimiter;
}

export const SEARCH_CACHE_TTL_SECONDS = 60 * 60 * 24;
export const SEARCH_CACHE_PREFIX = "search:v1:";
