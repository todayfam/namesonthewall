import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { getCasualtiesByYear } from "@/lib/dcas/queries";
import type { CasualtyRecord } from "@/lib/dcas/types";
import { logPageView } from "@/lib/events/page-view";

type Params = Promise<{ year: string }>;
type Search = Promise<{ page?: string }>;

const MIN_YEAR = 1956;
const MAX_YEAR = 2006;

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

function parseYear(raw: string): number | null {
  if (!/^\d{4}$/.test(raw)) return null;
  const y = parseInt(raw, 10);
  if (y < MIN_YEAR || y > MAX_YEAR) return null;
  return y;
}

function parsePage(raw: string | undefined): number {
  const n = parseInt(raw ?? "1", 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { year } = await params;
  return pageMetadata({
    topic: `${year}`,
    description: `American service members whose date of casualty falls in ${year}, as recorded in the National Archives DCAS dataset.`,
    path: `/year/${year}`,
  });
}

export default async function YearPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const { year: yearRaw } = await params;
  const { page: pageRaw } = await searchParams;
  const year = parseYear(yearRaw);
  if (year === null) notFound();
  const page = parsePage(pageRaw);

  await logPageView(`/year/${year}`);

  const { records, total } = await getCasualtiesByYear(year, page);

  const pageSize = 50;
  const firstIndex = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastIndex = Math.min(page * pageSize, total);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-16 space-y-8">
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-muted">
          Date of casualty
        </p>
        <h1 className="font-name text-3xl sm:text-4xl tracking-wide">
          {year}
        </h1>
        <p className="text-sm text-foreground/80">
          {total === 0
            ? `No records show a casualty date in ${year}.`
            : `${total.toLocaleString()} service members on the Vietnam Veterans Memorial have a recorded casualty date in ${year}.`}
        </p>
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
                <p className="text-sm text-muted mt-1">{formatSubtitle(r)}</p>
              </li>
            ))}
          </ul>

          <nav className="flex items-center justify-between text-sm pt-4">
            {page > 1 ? (
              <Link
                href={`/year/${year}?page=${page - 1}`}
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
                href={`/year/${year}?page=${page + 1}`}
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
