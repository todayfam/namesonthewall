import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { getSupabaseServiceClient } from "@/lib/supabase/server";
import { isBotUserAgent } from "./bot";

// Aggregate event logger. Server-side only — uses the Supabase service-role
// key, so it must never be imported by client components. Privacy posture:
// no cookies, no IP, no user-agent, no raw query text. Queries are stored
// as a short SHA1 prefix so we can deduplicate repeated searches without
// being able to read what people searched for.

export type EventType =
  | "page_view"
  | "search"
  | "name_view"
  | "vvmf_click";

type EventInput = {
  type: EventType;
  path?: string | null;
  // Page-view fields:
  referrer?: string | null;
  // Search-only fields:
  query?: string | null;
  parsed?: Record<string, unknown> | null;
  candidateCount?: number | null;
  rankedCount?: number | null;
  status?: string | null;
  cached?: boolean | null;
  // Record-pointer fields:
  recordId?: string | null;
  sourcePage?: string | null;
};

export function hashQuery(query: string): string {
  const normalized = query.trim().toLowerCase().replace(/\s+/g, " ");
  return createHash("sha1").update(normalized).digest("hex").slice(0, 16);
}

export async function logEvent(input: EventInput): Promise<void> {
  try {
    // Skip crawlers, scrapers, and bare HTTP clients so the admin
    // dashboard reflects human visitors. Bots are still free to crawl —
    // they're just not counted.
    const h = await headers();
    if (isBotUserAgent(h.get("user-agent"))) return;

    const supabase = getSupabaseServiceClient();
    await supabase.from("events").insert({
      type: input.type,
      path: input.path ?? null,
      referrer: input.referrer ?? null,
      query_hash: input.query ? hashQuery(input.query) : null,
      parsed: input.parsed ?? null,
      candidate_count: input.candidateCount ?? null,
      ranked_count: input.rankedCount ?? null,
      status: input.status ?? null,
      record_id: input.recordId ?? null,
      source_page: input.sourcePage ?? null,
      cached: input.cached ?? null,
    });
  } catch (err) {
    // Logging must never break the user-facing flow.
    console.error("logEvent failed:", err);
  }
}
