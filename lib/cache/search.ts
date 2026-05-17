import { createHash } from "node:crypto";
import { getRedis } from "@/lib/upstash/redis";

// Result cache for /api/search. Keyed by normalized-query SHA1 (16 hex
// chars). 24h TTL per CLAUDE.md. Stores any JSON-serializable shape;
// callers (lib/search/run.ts) are responsible for the value's structure.

// Bump the version whenever the cached SearchOutcome shape or default
// ordering changes — older entries get orphaned (expire on TTL) and the
// next visitor gets fresh results in the new format.
const CACHE_PREFIX = "search:v6:";
const TTL_SECONDS = 60 * 60 * 24;

function normalize(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, " ");
}

export function cacheKeyFor(query: string): string {
  const hash = createHash("sha1").update(normalize(query)).digest("hex");
  return CACHE_PREFIX + hash.slice(0, 16);
}

export async function readSearchCache<T>(query: string): Promise<T | null> {
  try {
    const redis = getRedis();
    const v = await redis.get<T>(cacheKeyFor(query));
    return v ?? null;
  } catch (err) {
    console.error("readSearchCache failed:", err);
    return null;
  }
}

export async function writeSearchCache<T>(
  query: string,
  value: T,
): Promise<void> {
  try {
    const redis = getRedis();
    await redis.setex(cacheKeyFor(query), TTL_SECONDS, value);
  } catch (err) {
    console.error("writeSearchCache failed:", err);
  }
}
