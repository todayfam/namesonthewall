import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/metadata";

// Tells crawlers (Google, Bing, DuckDuckGo) what they can fetch and where
// the sitemap lives. /admin is gated by token so it would 404 to a crawler
// anyway, but we list it here explicitly. /api/* is server-only.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
