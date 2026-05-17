import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSupabaseServiceClient } from "@/lib/supabase/server";
import { checkSpendCap } from "@/lib/cache/spend";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  robots: { index: false, follow: false, noarchive: true },
  title: "Admin",
};

type SearchParams = Promise<{ token?: string }>;

const WINDOW_MS = {
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
} as const;

type Counts = {
  pageViews: number;
  searches: number;
  nameViews: number;
  vvmfClicks: number;
  noMatches: number;
  aiFailures: number;
  overCap: number;
  cachedSearches: number;
};

async function countByType(
  since: string | null,
  type: string,
): Promise<number> {
  const supabase = getSupabaseServiceClient();
  let q = supabase
    .from("events")
    .select("*", { count: "exact", head: true })
    .eq("type", type);
  if (since) q = q.gte("created_at", since);
  const { count, error } = await q;
  if (error) console.error("admin countByType:", error.message);
  return count ?? 0;
}

async function countSearchStatus(
  since: string | null,
  status: string,
): Promise<number> {
  const supabase = getSupabaseServiceClient();
  let q = supabase
    .from("events")
    .select("*", { count: "exact", head: true })
    .eq("type", "search")
    .eq("status", status);
  if (since) q = q.gte("created_at", since);
  const { count, error } = await q;
  if (error) console.error("admin countSearchStatus:", error.message);
  return count ?? 0;
}

async function countCachedSearches(since: string | null): Promise<number> {
  const supabase = getSupabaseServiceClient();
  let q = supabase
    .from("events")
    .select("*", { count: "exact", head: true })
    .eq("type", "search")
    .eq("cached", true);
  if (since) q = q.gte("created_at", since);
  const { count, error } = await q;
  if (error) console.error("admin countCachedSearches:", error.message);
  return count ?? 0;
}

async function countsForWindow(
  sinceMs: number | null,
): Promise<Counts> {
  const since = sinceMs === null ? null : new Date(Date.now() - sinceMs).toISOString();
  const [
    pageViews,
    searches,
    nameViews,
    vvmfClicks,
    noMatches,
    aiFailures,
    overCap,
    cachedSearches,
  ] = await Promise.all([
    countByType(since, "page_view"),
    countByType(since, "search"),
    countByType(since, "name_view"),
    countByType(since, "vvmf_click"),
    countSearchStatus(since, "no_matches"),
    countSearchStatus(since, "ai_failed"),
    countSearchStatus(since, "over_cap"),
    countCachedSearches(since),
  ]);
  return {
    pageViews,
    searches,
    nameViews,
    vvmfClicks,
    noMatches,
    aiFailures,
    overCap,
    cachedSearches,
  };
}

async function topReferrers(
  sinceMs: number | null,
  limit = 15,
): Promise<Array<{ source: string; count: number }>> {
  const supabase = getSupabaseServiceClient();
  const since =
    sinceMs === null ? null : new Date(Date.now() - sinceMs).toISOString();
  // Supabase JS doesn't expose GROUP BY directly. For an admin page with
  // modest event volume, fetching the referrer column and aggregating in
  // JS is fine. Cap to 10k rows so this never blows up.
  let q = supabase.from("events").select("referrer").eq("type", "page_view");
  if (since) q = q.gte("created_at", since);
  const { data, error } = await q.limit(10000);
  if (error || !data) {
    if (error) console.error("admin topReferrers:", error.message);
    return [];
  }
  const counts = new Map<string, number>();
  for (const row of data as { referrer: string | null }[]) {
    const src = row.referrer ?? "direct";
    counts.set(src, (counts.get(src) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([source, count]) => ({ source, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

function pct(num: number, denom: number): string {
  if (denom === 0) return "—";
  return `${((num / denom) * 100).toFixed(1)}%`;
}

function Row({
  label,
  values,
}: {
  label: string;
  values: Array<number | string>;
}) {
  return (
    <tr className="border-b border-rule">
      <td className="py-2 pr-4 text-sm text-foreground/80">{label}</td>
      {values.map((v, i) => (
        <td key={i} className="py-2 px-3 text-right tabular-nums">
          {v}
        </td>
      ))}
    </tr>
  );
}

function HeadRow({ labels }: { labels: string[] }) {
  return (
    <tr className="border-b border-rule text-xs uppercase tracking-widest text-muted">
      <th className="py-2 pr-4 text-left font-normal"></th>
      {labels.map((l) => (
        <th key={l} className="py-2 px-3 text-right font-normal">
          {l}
        </th>
      ))}
    </tr>
  );
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { token } = await searchParams;
  const expected = process.env.ADMIN_TOKEN;
  if (!expected || !token || token !== expected) {
    notFound();
  }

  const [w24, w7, w30, wAll, refs30, refsAll, spend] = await Promise.all([
    countsForWindow(WINDOW_MS["24h"]),
    countsForWindow(WINDOW_MS["7d"]),
    countsForWindow(WINDOW_MS["30d"]),
    countsForWindow(null),
    topReferrers(WINDOW_MS["30d"]),
    topReferrers(null),
    checkSpendCap(),
  ]);

  const headers = ["24h", "7d", "30d", "All"];
  const allCol = (a: number, b: number, c: number, d: number) => [a, b, c, d];

  return (
    // The .no-flag-bg class triggers a CSS rule in globals.css that hides
    // the background flag video — keeps the admin chrome plain.
    <div className="no-flag-bg mx-auto w-full max-w-3xl px-4 py-10 sm:py-16 space-y-10">
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-muted">Admin</p>
        <h1 className="font-name text-3xl sm:text-4xl tracking-wide">
          Site metrics
        </h1>
        <p className="text-sm text-muted">
          Aggregate, server-side analytics. No per-visitor identification.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-xs uppercase tracking-widest text-muted">
          Activity
        </h2>
        <table className="w-full text-sm">
          <thead>
            <HeadRow labels={headers} />
          </thead>
          <tbody>
            <Row
              label="Page views"
              values={allCol(w24.pageViews, w7.pageViews, w30.pageViews, wAll.pageViews)}
            />
            <Row
              label="Searches"
              values={allCol(w24.searches, w7.searches, w30.searches, wAll.searches)}
            />
            <Row
              label="Names viewed"
              values={allCol(w24.nameViews, w7.nameViews, w30.nameViews, wAll.nameViews)}
            />
            <Row
              label="VVMF clicks"
              values={allCol(w24.vvmfClicks, w7.vvmfClicks, w30.vvmfClicks, wAll.vvmfClicks)}
            />
          </tbody>
        </table>
      </section>

      <section className="space-y-3">
        <h2 className="text-xs uppercase tracking-widest text-muted">
          Search funnel
        </h2>
        <table className="w-full text-sm">
          <thead>
            <HeadRow labels={headers} />
          </thead>
          <tbody>
            <Row
              label="Search → opened a name"
              values={[
                pct(w24.nameViews, w24.searches),
                pct(w7.nameViews, w7.searches),
                pct(w30.nameViews, w30.searches),
                pct(wAll.nameViews, wAll.searches),
              ]}
            />
            <Row
              label="Name → clicked VVMF"
              values={[
                pct(w24.vvmfClicks, w24.nameViews),
                pct(w7.vvmfClicks, w7.nameViews),
                pct(w30.vvmfClicks, w30.nameViews),
                pct(wAll.vvmfClicks, wAll.nameViews),
              ]}
            />
            <Row
              label="Searches with zero matches"
              values={[
                pct(w24.noMatches, w24.searches),
                pct(w7.noMatches, w7.searches),
                pct(w30.noMatches, w30.searches),
                pct(wAll.noMatches, wAll.searches),
              ]}
            />
            <Row
              label="Cache hit rate"
              values={[
                pct(w24.cachedSearches, w24.searches),
                pct(w7.cachedSearches, w7.searches),
                pct(w30.cachedSearches, w30.searches),
                pct(wAll.cachedSearches, wAll.searches),
              ]}
            />
          </tbody>
        </table>
        <p className="text-xs text-muted leading-relaxed pt-2">
          &ldquo;Search → opened a name&rdquo; is the closest proxy for
          &ldquo;found who they wanted.&rdquo; &ldquo;Searches with zero
          matches&rdquo; is the closest proxy for &ldquo;didn&apos;t find
          what they wanted.&rdquo;
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xs uppercase tracking-widest text-muted">
          Traffic sources
        </h2>
        <p className="text-xs text-muted">
          Where visitors arrive from (HTTP Referer at first page view).
          &ldquo;direct&rdquo; means no referrer — typed URL, bookmark,
          email link, etc.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
          <ReferrerList title="Last 30 days" rows={refs30} />
          <ReferrerList title="All time" rows={refsAll} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xs uppercase tracking-widest text-muted">
          Errors and limits
        </h2>
        <table className="w-full text-sm">
          <thead>
            <HeadRow labels={headers} />
          </thead>
          <tbody>
            <Row
              label="AI-failed searches"
              values={allCol(
                w24.aiFailures,
                w7.aiFailures,
                w30.aiFailures,
                wAll.aiFailures,
              )}
            />
            <Row
              label="Over-cap searches"
              values={allCol(w24.overCap, w7.overCap, w30.overCap, wAll.overCap)}
            />
          </tbody>
        </table>
      </section>

      <section className="space-y-3">
        <h2 className="text-xs uppercase tracking-widest text-muted">
          Anthropic spend today
        </h2>
        <p className="text-sm">
          <span className="text-foreground/80">Spent:</span>{" "}
          <span className="text-foreground">
            ${(spend.spentCents / 100).toFixed(2)}
          </span>{" "}
          <span className="text-muted">
            of ${(spend.capCents / 100).toFixed(2)} daily cap
          </span>
          {spend.over && <span className="text-accent"> · cap reached</span>}
        </p>
      </section>
    </div>
  );
}

function ReferrerList({
  title,
  rows,
}: {
  title: string;
  rows: Array<{ source: string; count: number }>;
}) {
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  return (
    <div className="space-y-2">
      <h3 className="text-xs uppercase tracking-widest text-muted">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">No data yet.</p>
      ) : (
        <table className="w-full text-sm">
          <tbody>
            {rows.map((r) => (
              <tr key={r.source} className="border-b border-rule">
                <td className="py-1 pr-3 text-foreground/90">{r.source}</td>
                <td className="py-1 px-2 text-right tabular-nums text-foreground">
                  {r.count.toLocaleString()}
                </td>
                <td className="py-1 pl-2 text-right tabular-nums text-muted text-xs w-16">
                  {pct(r.count, total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
