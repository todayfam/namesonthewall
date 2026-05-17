// Pricing for the Anthropic models we use. Update if the model changes.
// Source: console.anthropic.com pricing page. Values are CENTS per token
// so we can do all arithmetic in integer-ish numbers and avoid floating
// drift when tracking daily spend.
//
// Haiku 4.5 (claude-haiku-4-5-20251001):
//   - $1.00 per million input tokens  → 0.0001 cents per input token
//   - $5.00 per million output tokens → 0.0005 cents per output token
const HAIKU_4_5_INPUT_CENTS_PER_TOKEN = 1 / 10_000; // = 0.0001
const HAIKU_4_5_OUTPUT_CENTS_PER_TOKEN = 5 / 10_000; // = 0.0005

export function estimateCostCents(
  inputTokens: number,
  outputTokens: number,
): number {
  return (
    inputTokens * HAIKU_4_5_INPUT_CENTS_PER_TOKEN +
    outputTokens * HAIKU_4_5_OUTPUT_CENTS_PER_TOKEN
  );
}
