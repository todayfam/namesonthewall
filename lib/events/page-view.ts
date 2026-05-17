import { headers } from "next/headers";
import { logEvent } from "./log";
import { classifyReferrer } from "./referrer";

// Single helper for page_view logging. Reads the request headers, classifies
// the Referer into a short source label, and writes one row to the events
// table. Server-side only.
export async function logPageView(path: string): Promise<void> {
  const h = await headers();
  await logEvent({
    type: "page_view",
    path,
    referrer: classifyReferrer(h.get("referer"), h.get("host")),
  });
}
