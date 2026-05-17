import Anthropic from "@anthropic-ai/sdk";

export const RANKING_MODEL = "claude-haiku-4-5-20251001";

let cachedClient: Anthropic | null = null;

export function getAnthropicClient(): Anthropic {
  if (cachedClient) return cachedClient;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. See .env.example.",
    );
  }
  cachedClient = new Anthropic({ apiKey });
  return cachedClient;
}
