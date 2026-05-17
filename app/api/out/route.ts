import { NextResponse } from "next/server";
import { WALL_OF_FACES_URL } from "@/lib/dcas/vvmf";
import { logEvent } from "@/lib/events/log";

export const runtime = "nodejs";

// Outbound redirect to the VVMF Wall of Faces, with server-side click
// tracking. Every "Search the VVMF Wall of Faces" link goes through here
// so we can measure how many visitors actually follow through. The user
// is redirected to https://www.vvmf.org/Wall-of-Faces/ on the next hop.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const recordId = url.searchParams.get("r");
  const from = url.searchParams.get("from");

  void logEvent({
    type: "vvmf_click",
    recordId: recordId ?? undefined,
    sourcePage: from ?? undefined,
  });

  return NextResponse.redirect(WALL_OF_FACES_URL, { status: 302 });
}
