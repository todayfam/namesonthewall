import Link from "next/link";
import { pageMetadata, SITE_URL } from "@/lib/seo/metadata";
import {
  getStatsByYear,
  getStatsByBranch,
  getStatsByState,
} from "@/lib/dcas/queries";
import { JsonLd } from "@/lib/seo/jsonld";
import { BranchChart, StateChart, YearChart } from "./Charts";
import { logPageView } from "@/lib/events/page-view";

export const metadata = pageMetadata({
  topic: "Statistics",
  description:
    "Aggregate views of the National Archives DCAS Vietnam casualty dataset, grouped by year, branch, and home of record.",
  path: "/stats",
});

export default async function StatsPage() {
  await logPageView("/stats");
  const [byYear, byBranch, byState] = await Promise.all([
    getStatsByYear(),
    getStatsByBranch(),
    getStatsByState(),
  ]);

  const total = byYear.reduce((sum, r) => sum + r.deaths, 0);
  const yearMin = byYear.length ? byYear[0].year : null;
  const yearMax = byYear.length ? byYear[byYear.length - 1].year : null;

  const datasetSchema = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Vietnam Conflict Extract Data File (DCAS)",
    description:
      "American service member casualties of the Vietnam War, 1956–2006, from the Defense Casualty Analysis System.",
    url: `${SITE_URL}/stats`,
    license: "https://www.archives.gov/research/military/vietnam-war/electronic-records",
    isAccessibleForFree: true,
    creator: {
      "@type": "Organization",
      name: "United States National Archives and Records Administration",
    },
    distribution: {
      "@type": "DataDownload",
      contentUrl:
        "https://catalog.archives.gov/id/2240992",
    },
    variableMeasured: ["deaths by year", "deaths by branch", "deaths by home of record state"],
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-16 space-y-12">
      <JsonLd data={datasetSchema} />

      <header className="space-y-3">
        <h1 className="font-name text-3xl sm:text-4xl tracking-wide">
          Statistics
        </h1>
        <p className="text-base leading-relaxed text-foreground/90">
          Aggregate views of the {total.toLocaleString()} American service
          members recorded in the National Archives DCAS Vietnam Conflict
          Extract Data File
          {yearMin && yearMax
            ? `, with dates of casualty between ${yearMin} and ${yearMax}.`
            : "."}
        </p>
        <p className="text-sm text-muted">
          Source: National Archives DCAS, public domain. See{" "}
          <Link href="/about" className="underline underline-offset-2">
            about
          </Link>{" "}
          for caveats on counts.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="font-name text-xl sm:text-2xl tracking-wide">
          By year of casualty
        </h2>
        <p className="text-sm text-muted">
          Recorded date of incident or death, grouped by calendar year.
        </p>
        <YearChart data={byYear} />
      </section>

      <section className="space-y-3">
        <h2 className="font-name text-xl sm:text-2xl tracking-wide">
          By branch of service
        </h2>
        <p className="text-sm text-muted">
          Recorded service branch at the time of casualty.
        </p>
        <BranchChart data={byBranch} />
      </section>

      <section className="space-y-3">
        <h2 className="font-name text-xl sm:text-2xl tracking-wide">
          By home of record — top 20 states
        </h2>
        <p className="text-sm text-muted">
          The state, territory, or country listed as the service member&apos;s
          home of record. Only the 20 most-represented are shown.
        </p>
        <StateChart data={byState} />
        <p className="text-xs text-muted pt-2">
          Browse all{" "}
          {byState.length.toLocaleString()} home-of-record codes:{" "}
          {byState.slice(0, 8).map((s, i) => (
            <span key={s.stateCode}>
              {i > 0 && ", "}
              <Link
                href={`/state/${s.stateCode.toLowerCase()}`}
                className="underline underline-offset-2 hover:text-foreground"
              >
                {s.stateCode}
              </Link>
            </span>
          ))}
          , and so on.
        </p>
      </section>
    </div>
  );
}
