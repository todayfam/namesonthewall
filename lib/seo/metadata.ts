import type { Metadata } from "next";

export const SITE_NAME = "Names on the Wall";
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

type PageMetadataInput = {
  topic?: string;
  description: string;
  path: string;
};

// Returns Metadata for a page. The root layout sets a title template
// (`%s — Names on the Wall`), so:
//   - when `topic` is provided, return just the topic; the template wraps it.
//   - when `topic` is omitted (the home page), let the layout's `default`
//     title apply by omitting `title` entirely.
export function pageMetadata({
  topic,
  description,
  path,
}: PageMetadataInput): Metadata {
  const canonical = path === "/" ? SITE_URL : `${SITE_URL}${path}`;
  const ogTitle = topic ? `${topic} — ${SITE_NAME}` : SITE_NAME;
  return {
    ...(topic ? { title: topic } : {}),
    description,
    alternates: { canonical },
    openGraph: {
      title: ogTitle,
      description,
      url: canonical,
      siteName: SITE_NAME,
      type: "website",
    },
  };
}
