import { prefilterCandidates } from "@/lib/dcas/queries";
import { rankCandidates, type RankedMatch } from "@/lib/anthropic/rank";
import { parseQuery, structuredQueryIsEmpty } from "@/lib/anthropic/parse";
import type { StructuredQuery } from "@/lib/anthropic/parse";
import type { CasualtyRecord } from "@/lib/dcas/types";
import { readSearchCache, writeSearchCache } from "@/lib/cache/search";
import { checkSpendCap } from "@/lib/cache/spend";
import { logEvent } from "@/lib/events/log";

export type SearchBucket = "strong" | "possible" | "weak" | "fallback";

export type SearchResultItem = {
  record: CasualtyRecord;
  bucket: SearchBucket;
  reasoning: string | null;
};

export type SearchOutcome = {
  status: "ok" | "ai_failed" | "empty_query" | "no_matches" | "over_cap";
  items: SearchResultItem[];
  candidateCount: number;
  parsed: StructuredQuery | null;
  cached?: boolean;
};


function summarizeParsed(p: StructuredQuery) {
  return {
    nameHintCount: p.nameHints.length,
    stateCode: p.stateCode,
    branch: p.branch,
    year: p.year,
    hadCity: !!p.city,
    hadUnit: !!p.unitHint,
    hadRank: !!p.rank,
    hadOccupation: !!p.occupation,
    hadBirthYear: !!p.birthYear,
    hadRace: !!p.race,
    hadReligion: !!p.religion,
    hadEthnic: !!p.ethnicGroup,
    hadMarital: !!p.maritalStatus,
    hadGender: !!p.gender,
    hadCasualtyCountry: !!p.casualtyCountry,
    hadCasualtyCity: !!p.casualtyCity,
    hadCasualtyCategory: !!p.casualtyCategory,
    hadHostile: p.hostile !== null,
    hadPanel: !!p.panel,
    hadLine: !!p.line,
  };
}

export async function runSearch(query: string): Promise<SearchOutcome> {
  const trimmed = query.trim();
  if (!trimmed) {
    return {
      status: "empty_query",
      items: [],
      candidateCount: 0,
      parsed: null,
    };
  }

  const outcome = await runSearchInner(trimmed);

  // Log every non-empty search. Privacy: the raw query is hashed (16 hex)
  // before storage; the parsed object is summarized as counts/flags only,
  // never the raw name tokens. See lib/events/log.ts.
  void logEvent({
    type: "search",
    query: trimmed,
    parsed: outcome.parsed ? summarizeParsed(outcome.parsed) : null,
    candidateCount: outcome.candidateCount,
    rankedCount: outcome.items.length,
    status: outcome.status,
    cached: outcome.cached ?? false,
  });

  return outcome;
}

async function runSearchInner(trimmed: string): Promise<SearchOutcome> {

  // Cache check — instant return for repeated queries within 24h. The
  // cache key is a normalized-query SHA1, so "Jim from Michigan" and
  // "  jim from  michigan " hit the same entry.
  const cached = await readSearchCache<SearchOutcome>(trimmed);
  if (cached) {
    return { ...cached, cached: true };
  }

  // Daily spend cap: before any paid AI call, make sure we're under the
  // day's allowance. Cap is variable by calendar date (see lib/cache/spend.ts):
  // $5/day baseline, $50/day on Memorial Day / July 3-5 / Labor Day weekends.
  const spend = await checkSpendCap();
  if (spend.over) {
    console.warn(
      `Daily AI spend cap reached: ${(spend.spentCents / 100).toFixed(2)} >= $${(spend.capCents / 100).toFixed(2)}`,
    );
    return {
      status: "over_cap",
      items: [],
      candidateCount: 0,
      parsed: null,
    };
  }

  // Step 1 — AI parse: turn the free-text query into a structured filter.
  let parsed: StructuredQuery | null = null;
  try {
    parsed = await parseQuery(trimmed);
  } catch (err) {
    console.error("parseQuery failed:", err);
    return {
      status: "ai_failed",
      items: [],
      candidateCount: 0,
      parsed: null,
    };
  }

  if (!parsed || structuredQueryIsEmpty(parsed)) {
    return {
      status: "no_matches",
      items: [],
      candidateCount: 0,
      parsed,
    };
  }

  // Step 2 — Smart prefilter using the parsed structure.
  const candidates = await prefilterCandidates(parsed);
  if (candidates.length === 0) {
    const outcome: SearchOutcome = {
      status: "no_matches",
      items: [],
      candidateCount: 0,
      parsed,
    };
    void writeSearchCache(trimmed, outcome);
    return outcome;
  }

  // Step 3 — Claude rerank over the candidate pool.
  let ranked: RankedMatch[] = [];
  let aiFailed = false;
  try {
    ranked = await rankCandidates(trimmed, candidates);
  } catch (err) {
    console.error("rank failed:", err);
    aiFailed = true;
  }

  if (aiFailed) {
    const items: SearchResultItem[] = candidates
      .slice(0, 10)
      .map((r) => ({ record: r, bucket: "fallback", reasoning: null }));
    // Don't cache failures — the next visitor should get a real try.
    return {
      status: "ai_failed",
      items,
      candidateCount: candidates.length,
      parsed,
    };
  }

  if (ranked.length === 0) {
    const outcome: SearchOutcome = {
      status: "no_matches",
      items: [],
      candidateCount: candidates.length,
      parsed,
    };
    void writeSearchCache(trimmed, outcome);
    return outcome;
  }

  const byId = new Map(candidates.map((c) => [c.id, c]));
  const items: SearchResultItem[] = [];
  for (const m of ranked) {
    const rec = byId.get(m.record_id);
    if (!rec) continue;
    items.push({
      record: rec,
      bucket: m.confidence_bucket,
      reasoning: m.reasoning,
    });
  }

  // Group strong + possible above weak, alphabetical within each group.
  // The page renders the two groups in separate sections ("Likely matches"
  // / "Other possibilities") so the visual hierarchy carries the match
  // quality while preserving the memorial-roll alphabetical feel.
  const GROUP: Record<SearchBucket, number> = {
    strong: 0,
    possible: 0,
    weak: 1,
    fallback: 2,
  };
  items.sort((a, b) => {
    const g = GROUP[a.bucket] - GROUP[b.bucket];
    if (g !== 0) return g;
    const byLast = a.record.lastName.localeCompare(b.record.lastName);
    if (byLast !== 0) return byLast;
    return a.record.firstName.localeCompare(b.record.firstName);
  });

  const outcome: SearchOutcome = {
    status: "ok",
    items,
    candidateCount: candidates.length,
    parsed,
  };
  void writeSearchCache(trimmed, outcome);
  return outcome;
}
