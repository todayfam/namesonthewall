// Identifies automated clients — search-engine crawlers, AI scrapers, SEO
// tools, social link-preview fetchers, headless browsers, and bare HTTP
// clients. Analytics logging is skipped for these so the admin dashboard
// reflects human visitors, not crawler traffic.
//
// Crawlers are still free to crawl (that's good for SEO) — we just don't
// count them as people.
const BOT_PATTERN =
  /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|embedly|whatsapp|telegram|slack|discord|lighthouse|headless|google-extended|gpt|anthropic|claude|perplexity|bytespider|ahrefs|semrush|yandex|baidu|duckduck|applebot|petal|amazonbot|dataforseo|screaming|python-requests|curl\/|wget|axios|node-fetch|go-http|okhttp/i;

export function isBotUserAgent(ua: string | null | undefined): boolean {
  // A request with no User-Agent header at all is almost always a script
  // or scraper — real browsers always send one.
  if (!ua || ua.trim().length === 0) return true;
  return BOT_PATTERN.test(ua);
}
