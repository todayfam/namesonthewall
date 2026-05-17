import { getAnthropicClient, RANKING_MODEL } from "./client";
import { buildRankingUserMessage, RANKING_SYSTEM_PROMPT } from "./prompts";
import { estimateCostCents } from "./pricing";
import { recordSpend } from "@/lib/cache/spend";
import type { CasualtyRecord } from "@/lib/dcas/types";

export type RankedMatch = {
  record_id: string;
  confidence_bucket: "strong" | "possible" | "weak";
  reasoning: string;
};

function extractJsonArray(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    // fall through
  }
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

function isValidMatch(x: unknown): x is RankedMatch {
  if (!x || typeof x !== "object") return false;
  const r = x as Record<string, unknown>;
  return (
    typeof r.record_id === "string" &&
    (r.confidence_bucket === "strong" ||
      r.confidence_bucket === "possible" ||
      r.confidence_bucket === "weak") &&
    typeof r.reasoning === "string"
  );
}

export async function rankCandidates(
  query: string,
  candidates: CasualtyRecord[],
): Promise<RankedMatch[]> {
  const client = getAnthropicClient();
  const response = await client.messages.create({
    model: RANKING_MODEL,
    max_tokens: 8192,
    system: RANKING_SYSTEM_PROMPT,
    messages: [
      { role: "user", content: buildRankingUserMessage(query, candidates) },
    ],
  });

  void recordSpend(
    estimateCostCents(
      response.usage?.input_tokens ?? 0,
      response.usage?.output_tokens ?? 0,
    ),
  );

  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") return [];

  const parsed = extractJsonArray(textBlock.text);
  if (!Array.isArray(parsed)) return [];

  // Dedupe by record_id — Claude occasionally repeats an id across multiple
  // ranked entries; keep only the first occurrence (highest confidence).
  const valid = parsed.filter(isValidMatch);
  const seen = new Set<string>();
  const out: RankedMatch[] = [];
  for (const m of valid) {
    if (seen.has(m.record_id)) continue;
    seen.add(m.record_id);
    out.push(m);
  }
  return out;
}
