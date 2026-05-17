import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { getCasualtiesByPanel } from "@/lib/dcas/queries";
import type { CasualtyRecord } from "@/lib/dcas/types";
import { logPageView } from "@/lib/events/page-view";

type Params = Promise<{ "panel-line": string }>;
type Search = Promise<{ page?: string }>;

// URL forms accepted:
//   /panel/63W           → all names on panel 63W
//   /panel/63W-014       → just the names at panel 63W, line 014
function parsePanelLine(raw: string): { panel: string; line: string | null } {
  const decoded = decodeURIComponent(raw);
  const idx = decoded.indexOf("-");
  if (idx === -1) {
    return { panel: decoded.toUpperCase(), line: null };
  }
  return {
    panel: decoded.slice(0, idx).toUpperCase(),
    line: decoded.slice(idx + 1),
  };
}

function parsePage(raw: string | undefined): number {
  const n = parseInt(raw ?? "1", 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

function formatSubtitle(r: CasualtyRecord): string {
  const parts: string[] = [];
  if (r.branch) parts.push(r.branch);
  if (r.rank) parts.push(r.rank);
  if (r.homeCity && r.homeStateCode) {
    parts.push(`${r.homeCity}, ${r.homeStateCode}`);
  }
  if (r.dateOfCasualty) parts.push(r.dateOfCasualty);
  return parts.join(" · ");
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { "panel-line": raw } = await params;
  const { panel, line } = parsePanelLine(raw);
  const topic = line ? `Panel ${panel} · Line ${line}` : `Panel ${panel}`;
  const description = line
    ? `Names inscribed at panel ${panel}, line ${line} of the Vietnam Veterans Memorial Wall.`
    : `Names inscribed at panel ${panel} of the Vietnam Veterans Memorial Wall.`;
  return pageMetadata({
    topic,
    description,
    path: `/panel/${raw}`,
  });
}

export default async function PanelPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const { "panel-line": raw } = await params;
  const { page: pageRaw } = await searchParams;
  const { panel, line } = parsePanelLine(raw);
  const page = parsePage(pageRaw);

  await logPageView(`/panel/${raw}`);

  const { records, total } = await getCasualtiesByPanel(panel, line, page);

  const pageSize = 50;
  const firstIndex = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastIndex = Math.min(page * pageSize, total);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const heading = line ? `Panel ${panel} · Line ${line}` : `Panel ${panel}`;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-16 space-y-8">
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-muted">
          Vietnam Veterans Memorial
        </p>
        <h1 className="font-name text-3xl sm:text-4xl tracking-wide">
          {heading}
        </h1>
        <p className="text-sm text-foreground/80">
          {total === 0
            ? `No records found at ${heading}.`
            : line
              ? `${total.toLocaleString()} ${total === 1 ? "name is" : "names are"} inscribed at panel ${panel}, line ${line}.`
              : `${total.toLocaleString()} names are inscribed on panel ${panel}.`}
        </p>
        {line && (
          <p className="text-sm">
            <Link
              href={`/panel/${panel}`}
              className="text-muted hover:text-foreground underline underline-offset-2"
            >
              All names on panel {panel}
            </Link>
          </p>
        )}
      </header>

      {records.length > 0 && (
        <>
          <p className="text-xs uppercase tracking-widest text-muted">
            Showing {firstIndex.toLocaleString()}–{lastIndex.toLocaleString()}{" "}
            of {total.toLocaleString()}
          </p>

          <ul className="divide-y divide-rule">
            {records.map((r) => (
              <li key={r.id} className="py-4">
                <Link
                  href={`/name/${r.id}`}
                  className="font-name text-xl tracking-wide leading-tight hover:text-accent"
                >
                  {r.fullName}
                </Link>
                <p className="text-sm text-muted mt-1">
                  {formatSubtitle(r)}
                  {!line && r.line && (
                    <span className="ml-2 text-muted">· Line {r.line}</span>
                  )}
                </p>
              </li>
            ))}
          </ul>

          <nav className="flex items-center justify-between text-sm pt-4">
            {page > 1 ? (
              <Link
                href={`/panel/${raw}?page=${page - 1}`}
                className="text-muted hover:text-foreground"
              >
                ← Previous
              </Link>
            ) : (
              <span />
            )}
            <span className="text-muted">
              Page {page} of {totalPages.toLocaleString()}
            </span>
            {page < totalPages ? (
              <Link
                href={`/panel/${raw}?page=${page + 1}`}
                className="text-muted hover:text-foreground"
              >
                Next →
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </>
      )}
    </div>
  );
}
