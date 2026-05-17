# AI Ranking Prompt and JSON Contract

Reference for the two-stage search pipeline: SQL prefilter → Claude rerank.

<!-- TODO: fill in with:
- The system prompt sent to Haiku 4.5
- The user-message template (how candidate records are formatted)
- The exact JSON schema Claude must return:
    [{ "record_id": string, "confidence_bucket": "strong"|"possible"|"weak",
       "reasoning": string }]
- Examples of strong vs. possible vs. weak matches
- Fallback behavior when the API errors or returns invalid JSON
- Upstash cache key format (normalized query hash) and 24h TTL rationale
-->
