import { NextResponse } from "next/server";
import { runSearch } from "@/lib/search/run";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { query?: string } | null;
  const query = body?.query?.trim() ?? "";
  if (!query) {
    return NextResponse.json(
      { status: "empty_query", items: [], candidateCount: 0 },
      { status: 400 },
    );
  }
  try {
    const result = await runSearch(query);
    return NextResponse.json(result);
  } catch (err) {
    console.error("search failed:", err);
    return NextResponse.json(
      { status: "error", message: "search failed" },
      { status: 500 },
    );
  }
}
