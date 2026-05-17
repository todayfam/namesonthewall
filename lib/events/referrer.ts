// Classify a raw HTTP Referer header into a short source label suitable
// for grouping ("google", "reddit", "direct", or a bare hostname for
// anything we don't recognize). Same-site referrers collapse to "direct"
// — we only care about external traffic sources here.

const SOURCES: Array<{ test: (host: string) => boolean; name: string }> = [
  { test: (h) => /(^|\.)google\./.test(h), name: "google" },
  { test: (h) => h === "bing.com" || h.endsWith(".bing.com"), name: "bing" },
  { test: (h) => h.endsWith("yahoo.com"), name: "yahoo" },
  { test: (h) => h === "duckduckgo.com", name: "duckduckgo" },
  { test: (h) => h === "reddit.com" || h.endsWith(".reddit.com"), name: "reddit" },
  {
    test: (h) =>
      h === "facebook.com" || h.endsWith(".facebook.com") || h === "fb.com",
    name: "facebook",
  },
  {
    test: (h) =>
      h === "twitter.com" ||
      h === "x.com" ||
      h.endsWith(".twitter.com") ||
      h.endsWith(".x.com") ||
      h === "t.co",
    name: "twitter/x",
  },
  { test: (h) => h === "instagram.com" || h.endsWith(".instagram.com"), name: "instagram" },
  { test: (h) => h.endsWith("linkedin.com") || h === "lnkd.in", name: "linkedin" },
  {
    test: (h) =>
      h === "youtube.com" || h.endsWith(".youtube.com") || h === "youtu.be",
    name: "youtube",
  },
  { test: (h) => h === "tiktok.com" || h.endsWith(".tiktok.com"), name: "tiktok" },
  { test: (h) => h === "vvmf.org" || h.endsWith(".vvmf.org"), name: "vvmf.org" },
  { test: (h) => h === "nps.gov" || h.endsWith(".nps.gov"), name: "nps.gov" },
  { test: (h) => h === "news.ycombinator.com", name: "hacker news" },
];

export function classifyReferrer(
  refererHeader: string | null,
  hostHeader: string | null,
): string {
  if (!refererHeader) return "direct";
  let host: string;
  try {
    host = new URL(refererHeader).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "direct";
  }
  if (!host) return "direct";
  const ourHost = (hostHeader ?? "")
    .toLowerCase()
    .replace(/^www\./, "")
    .split(":")[0];
  if (ourHost && host === ourHost) return "direct";
  for (const s of SOURCES) {
    if (s.test(host)) return s.name;
  }
  return host;
}
