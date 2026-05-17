import { Suspense } from "react";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo/metadata";
import {
  runSearch,
  type SearchBucket,
  type SearchOutcome,
  type SearchResultItem,
} from "@/lib/search/run";
import type { CasualtyRecord } from "@/lib/dcas/types";
import type { StructuredQuery } from "@/lib/anthropic/parse";
import { displayName } from "@/lib/dcas/format";
import { logPageView } from "@/lib/events/page-view";

export const metadata = pageMetadata({
  description:
    "A free, public reference for the 58,220 American service members who died in the Vietnam War. Find a name on the Memorial Wall, or remember someone from home.",
  path: "/",
});

type SearchParams = Promise<{ q?: string }>;

const BUCKET_LABEL: Record<SearchBucket, string> = {
  strong: "Strong match",
  possible: "Possible match",
  weak: "Weak match",
  fallback: "Candidate",
};

const BUCKET_CLASS: Record<SearchBucket, string> = {
  strong: "text-accent",
  possible: "text-foreground",
  weak: "text-muted",
  fallback: "text-muted",
};

function formatSubtitle(r: CasualtyRecord): string {
  const parts: string[] = [];
  if (r.branch) parts.push(r.branch);
  if (r.rank) parts.push(r.rank);
  if (r.homeCity) {
    parts.push(
      r.homeStateCode ? `${r.homeCity}, ${r.homeStateCode}` : r.homeCity,
    );
  } else if (r.homeStateCode) {
    parts.push(r.homeStateCode);
  }
  if (r.dateOfCasualty) parts.push(r.dateOfCasualty);
  return parts.join(" · ");
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  // Aggregate analytics — no cookies, no IP, no raw query.
  await logPageView("/");

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-16">
      <section className="space-y-4">
        <h1 className="font-name text-3xl sm:text-4xl tracking-wide">
          U.S. Vietnam War Casualties
        </h1>
        <p className="text-base sm:text-lg leading-relaxed text-foreground/90">
          A free, public reference for the 58,220 American service members
          who died in the Vietnam War. For visitors to the Memorial Wall in
          Washington, D.C., and for anyone who wants to remember someone
          from home.
        </p>
        <p className="text-sm leading-relaxed text-muted">
          Describe what you remember. For photographs and personal
          remembrances posted by family and friends, visit the{" "}
          <a
            href="https://www.vvmf.org/Wall-of-Faces/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-foreground"
          >
            VVMF Wall of Faces
          </a>{" "}
          and search by name.
        </p>
      </section>

      <form action="/" method="get" role="search" className="mt-8 space-y-3">
        <label htmlFor="q" className="sr-only">
          Search
        </label>
        <textarea
          id="q"
          name="q"
          defaultValue={query}
          placeholder="We all called him Walker. Marine from Akron, Ohio, killed in 1968 in Khe Sanh."
          autoComplete="off"
          rows={4}
          className="block w-full min-h-[7rem] rounded-sm border border-rule bg-transparent px-4 py-3 text-base leading-relaxed text-foreground placeholder:text-muted focus:outline-none focus:border-accent resize-y"
        />
        <div className="flex">
          <button
            type="submit"
            className="w-full sm:w-auto sm:ml-auto h-12 rounded-sm border border-rule px-6 text-base text-foreground hover:border-accent"
          >
            Search
          </button>
        </div>
        <details className="text-xs text-muted">
          <summary className="cursor-pointer select-none hover:text-foreground">
            What can I include in the search?
          </summary>
          <div className="mt-3 space-y-2 leading-relaxed">
            <p>
              Anything you remember helps. The more specific, the better the
              match.
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <span className="text-foreground/90">Names</span> — first,
                last, middle, or a nickname (Jimmy, Bob, Bill).
              </li>
              <li>
                <span className="text-foreground/90">Where they were from</span>{" "}
                — city, state, county, or country (Detroit; Michigan; Wayne
                County; Puerto Rico).
              </li>
              <li>
                <span className="text-foreground/90">Service</span> — branch
                (Army, Marines, Navy, Air Force, Coast Guard), rank, unit
                (101st Airborne, USS Maddox), or job (infantryman, medic,
                helicopter pilot).
              </li>
              <li>
                <span className="text-foreground/90">When</span> — year of
                death, year of birth, age, or a battle (Tet Offensive, Khe
                Sanh, Easter Offensive).
              </li>
              <li>
                <span className="text-foreground/90">Personal details</span>{" "}
                — race, religion, ethnicity, marital status. These help
                narrow when memory is partial.
              </li>
              <li>
                <span className="text-foreground/90">Where they died</span>{" "}
                — country (Vietnam, Cambodia, Laos), city (Saigon, Hue), or
                circumstance (combat, helicopter crash, missing in action).
              </li>
              <li>
                <span className="text-foreground/90">Memorial location</span>{" "}
                — panel and line (panel 63W, line 14) if you have them.
              </li>
            </ul>
          </div>
        </details>
      </form>

      {query ? (
        // Suspense + an async server component lets the static parts above
        // (heading, form) paint immediately while the slow search streams
        // in. `key={query}` forces a re-suspend whenever the query changes
        // so a stale result never flashes during a new search.
        <Suspense key={query} fallback={<SearchLoading />}>
          <SearchResults query={query} />
        </Suspense>
      ) : (
        <section className="mt-10 border-t border-rule pt-8">
          <p className="text-sm text-muted">
            Aggregate views:{" "}
            <Link className="underline" href="/stats">
              statistics
            </Link>
            ,{" "}
            <Link className="underline" href="/about">
              about this site
            </Link>
            .
          </p>
        </section>
      )}
    </div>
  );
}

function SearchLoading() {
  return (
    <section className="mt-10 border-t border-rule pt-8 space-y-8">
      <div className="space-y-3">
        <p className="text-sm text-foreground/90 flex items-center gap-3">
          <span
            aria-hidden
            className="inline-block h-2 w-2 rounded-full bg-accent animate-pulse"
          />
          Searching the National Archives…
        </p>
        <p className="text-xs text-muted leading-relaxed">
          This may take up to a minute on the first query for a name.
          Repeat queries return instantly.
        </p>
      </div>

      {/* America 250 acknowledgement — visible during the wait, restrained
          to memorial tone. The site exists in part because of how many
          Americans are taking time this anniversary year to remember
          those who served. */}
      <div className="mx-auto max-w-md text-center space-y-3 border-t border-b border-rule py-8">
        <p className="font-name text-2xl sm:text-3xl tracking-[0.4em] text-accent">
          1776 · 2026
        </p>
        <p className="text-xs uppercase tracking-widest text-muted">
          America&apos;s 250th year
        </p>
        <p className="text-sm leading-relaxed text-foreground/80 italic">
          As the country marks two and a half centuries, the names of those
          who served and didn&apos;t come home remain.
        </p>
      </div>
    </section>
  );
}

async function SearchResults({ query }: { query: string }) {
  const result = await runSearch(query);
  return <ResultsView result={result} />;
}

function ResultsView({ result }: { result: SearchOutcome }) {
  if (result.status === "empty_query") return null;

  return (
    <section className="mt-10 border-t border-rule pt-8 space-y-6">
      {result.parsed && <ParsedFilterBar parsed={result.parsed} />}

      {result.status === "no_matches" && (
        <NoMatchesMessage parsed={result.parsed} />
      )}

      {result.status === "ai_failed" && (
        <p className="text-sm text-muted">
          Ranking was unavailable for this request. Showing unranked
          candidates from the dataset.
        </p>
      )}

      {result.status === "over_cap" && (
        <p className="text-sm text-muted">
          Search is briefly unavailable due to a daily cap. Please try again
          tomorrow.
        </p>
      )}

      {result.items.length > 0 && (
        <>
          <ResultCountSummary items={result.items} />
          <RefinementSuggestion result={result} />
          <ResultGroups items={result.items} />
        </>
      )}
    </section>
  );
}

function ParsedFilterBar({ parsed }: { parsed: StructuredQuery }) {
  const parts: { label: string; value: string }[] = [];
  if (parsed.nameHints.length > 0) {
    const shown = parsed.nameHints.slice(0, 4);
    const more = parsed.nameHints.length > 4 ? ` +${parsed.nameHints.length - 4}` : "";
    parts.push({ label: "name", value: shown.join(" / ") + more });
  }
  if (parsed.stateCode) parts.push({ label: "state", value: parsed.stateCode });
  if (parsed.branch) parts.push({ label: "branch", value: parsed.branch });
  if (parsed.year) parts.push({ label: "year", value: String(parsed.year) });
  if (parsed.city) parts.push({ label: "city", value: parsed.city });
  if (parsed.unitHint) parts.push({ label: "unit", value: parsed.unitHint });
  if (parsed.rank) parts.push({ label: "rank", value: parsed.rank });
  if (parsed.occupation) parts.push({ label: "job", value: parsed.occupation });
  if (parsed.birthYear) parts.push({ label: "born", value: String(parsed.birthYear) });
  if (parsed.race) parts.push({ label: "race", value: parsed.race });
  if (parsed.religion) parts.push({ label: "religion", value: parsed.religion });
  if (parsed.ethnicGroup) parts.push({ label: "ethnic", value: parsed.ethnicGroup });
  if (parsed.maritalStatus) parts.push({ label: "marital", value: parsed.maritalStatus });
  if (parsed.gender) parts.push({ label: "gender", value: parsed.gender });
  if (parsed.casualtyCountry) parts.push({ label: "where died", value: parsed.casualtyCountry });
  if (parsed.casualtyCity) parts.push({ label: "place of death", value: parsed.casualtyCity });
  if (parsed.panel) parts.push({ label: "panel", value: parsed.panel });
  if (parsed.line) parts.push({ label: "line", value: parsed.line });
  // casualtyCategory and hostile are intentionally not shown here: per
  // CLAUDE.md they're matching signal, not public surface.

  if (parts.length === 0) return null;

  return (
    <p className="text-xs leading-relaxed text-muted">
      <span className="uppercase tracking-widest text-muted">
        Looking for:
      </span>{" "}
      {parts.map((p, i) => (
        <span key={p.label}>
          {i > 0 && <span className="mx-1 text-rule">·</span>}
          <span className="text-foreground/80">{p.label}=</span>
          <span className="text-foreground">{p.value}</span>
        </span>
      ))}
    </p>
  );
}

function ResultCountSummary({ items }: { items: SearchResultItem[] }) {
  let strong = 0;
  let possible = 0;
  let weak = 0;
  let fallback = 0;
  for (const it of items) {
    if (it.bucket === "strong") strong++;
    else if (it.bucket === "possible") possible++;
    else if (it.bucket === "weak") weak++;
    else fallback++;
  }
  const parts: string[] = [];
  if (strong > 0) parts.push(`${strong} strong ${strong === 1 ? "match" : "matches"}`);
  if (possible > 0) parts.push(`${possible} possible`);
  if (weak > 0) parts.push(`${weak} weak`);
  if (fallback > 0) parts.push(`${fallback} unranked`);
  return (
    <p className="text-sm text-foreground/80">{parts.join(" · ")}</p>
  );
}

function RefinementSuggestion({ result }: { result: SearchOutcome }) {
  const parsed = result.parsed;
  if (!parsed) return null;

  const total = result.items.length;
  const hasGoodMatch = result.items.some(
    (i) => i.bucket === "strong" || i.bucket === "possible",
  );

  // Too broad: many results and no clearly-good matches → suggest adding
  // a narrowing detail the user hasn't provided.
  if (total > 30 && !hasGoodMatch) {
    const missing: string[] = [];
    if (!parsed.year) missing.push("a year");
    if (!parsed.city) missing.push("a city");
    if (parsed.nameHints.length < 2) missing.push("a last name");
    if (missing.length > 0) {
      return (
        <p className="text-xs text-muted italic">
          Many possible matches. Try adding{" "}
          {missing.slice(0, 2).join(" or ")} to narrow.
        </p>
      );
    }
  }
  return null;
}

function NoMatchesMessage({
  parsed,
}: {
  parsed: StructuredQuery | null;
}) {
  const removable: string[] = [];
  if (parsed?.city) removable.push(`"${parsed.city}"`);
  if (parsed?.year) removable.push(`the year ${parsed.year}`);
  if (parsed?.unitHint) removable.push(`"${parsed.unitHint}"`);

  return (
    <div className="space-y-2">
      <p className="text-sm text-foreground/80">
        No records matched that description.
      </p>
      {removable.length > 0 ? (
        <p className="text-xs text-muted italic">
          Try removing {removable.slice(0, 2).join(" or ")}, or a different
          spelling of the name.
        </p>
      ) : (
        <p className="text-xs text-muted italic">
          Try fewer details, or a different spelling of the name.
        </p>
      )}
    </div>
  );
}

function ResultGroups({ items }: { items: SearchResultItem[] }) {
  const likely = items.filter(
    (i) => i.bucket === "strong" || i.bucket === "possible",
  );
  const other = items.filter((i) => i.bucket === "weak");
  const fallback = items.filter((i) => i.bucket === "fallback");

  return (
    <div className="space-y-10">
      {likely.length > 0 && (
        <ResultSection
          heading="Likely matches"
          count={likely.length}
          items={likely}
        />
      )}
      {other.length > 0 && (
        <ResultSection
          heading="Other possibilities"
          count={other.length}
          items={other}
        />
      )}
      {fallback.length > 0 && (
        <ResultSection
          heading="Candidates"
          count={fallback.length}
          items={fallback}
        />
      )}
    </div>
  );
}

function ResultSection({
  heading,
  count,
  items,
}: {
  heading: string;
  count: number;
  items: SearchResultItem[];
}) {
  return (
    <div className="space-y-4">
      <h2 className="text-xs uppercase tracking-widest text-muted">
        {heading} ({count})
      </h2>
      <ul className="divide-y divide-rule">
        {items.map((item) => (
          <ResultRow key={item.record.id} item={item} />
        ))}
      </ul>
    </div>
  );
}

function ResultRow({ item }: { item: SearchResultItem }) {
  const { record, bucket, reasoning } = item;
  return (
    <li className="py-5 space-y-1">
      <p
        className={`text-xs uppercase tracking-widest ${BUCKET_CLASS[bucket]}`}
      >
        {BUCKET_LABEL[bucket]}
      </p>
      <Link
        href={`/name/${record.id}`}
        className="block font-name text-2xl sm:text-3xl tracking-wide leading-tight hover:text-accent"
      >
        {displayName(record)}
      </Link>
      <p className="text-sm text-foreground/80">{formatSubtitle(record)}</p>
      {record.panel && (
        <p className="text-sm text-muted">
          Panel {record.panel} · Line {record.line}
        </p>
      )}
      {reasoning && (
        <p className="text-sm text-foreground/70 italic leading-relaxed">
          {reasoning}
        </p>
      )}
      <p className="text-xs">
        <a
          href={`/api/out?r=${encodeURIComponent(record.id)}&from=search`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-muted hover:text-accent underline underline-offset-2"
        >
          Search the VVMF Wall of Faces ↗
        </a>
      </p>
    </li>
  );
}
