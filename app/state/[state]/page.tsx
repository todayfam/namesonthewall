import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { getCasualtiesByState, getStateName } from "@/lib/dcas/queries";
import type { CasualtyRecord } from "@/lib/dcas/types";
import { logPageView } from "@/lib/events/page-view";

type Params = Promise<{ state: string }>;
type Search = Promise<{ page?: string }>;

function formatSubtitle(r: CasualtyRecord): string {
  const parts: string[] = [];
  if (r.branch) parts.push(r.branch);
  if (r.rank) parts.push(r.rank);
  if (r.homeCity) parts.push(r.homeCity);
  if (r.dateOfCasualty) parts.push(r.dateOfCasualty);
  return parts.join(" · ");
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
  const { state } = await params;
  const code = state.toUpperCase();
  const fullName = await getStateName(code);
  const label = fullName ?? code;
  return pageMetadata({
    topic: `${label} home of record`,
    description: `American service members listed with ${label} as their home of record on the Vietnam Veterans Memorial Wall.`,
    path: `/state/${state}`,
  });
}

export default async function StatePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const { state } = await params;
  const { page: pageRaw } = await searchParams;
  const code = state.toUpperCase();
  const page = parsePage(pageRaw);

  await logPageView(`/state/${state}`);

  const [{ records, total }, stateName] = await Promise.all([
    getCasualtiesByState(code, page),
    getStateName(code),
  ]);

  const label = stateName ?? code;
  const pageSize = 50;
  const firstIndex = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastIndex = Math.min(page * pageSize, total);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-16 space-y-8">
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-muted">
          Home of record
        </p>
        <h1 className="font-name text-3xl sm:text-4xl tracking-wide">
          {label}
        </h1>
        <p className="text-sm text-foreground/80">
          {total === 0
            ? `No service members are listed with ${label} as their home of record.`
            : `${total.toLocaleString()} service members listed ${label} as their home of record on the Vietnam Veterans Memorial Wall.`}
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
                href={`/state/${state}?page=${page - 1}`}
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
                href={`/state/${state}?page=${page + 1}`}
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
