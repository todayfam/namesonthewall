import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata, SITE_URL } from "@/lib/seo/metadata";
import { getCasualtyById } from "@/lib/dcas/queries";
import { JsonLd } from "@/lib/seo/jsonld";
import { logEvent } from "@/lib/events/log";
import { logPageView } from "@/lib/events/page-view";

type Params = Promise<{ id: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { id } = await params;
  const record = await getCasualtyById(id);
  if (!record) {
    return pageMetadata({
      topic: "Record not found",
      description: `Memorial record ${id} from the National Archives DCAS dataset.`,
      path: `/name/${id}`,
    });
  }
  const hometown =
    record.homeCity && record.homeStateCode
      ? ` from ${record.homeCity}, ${record.homeStateCode}`
      : "";
  return pageMetadata({
    topic: record.fullName,
    description: `${record.fullName}${record.branch ? `, ${record.branch}` : ""}${hometown}, commemorated on the Vietnam Veterans Memorial Wall.`,
    path: `/name/${id}`,
  });
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-widest text-muted">{label}</dt>
      <dd className="mt-1 text-foreground/90">{value}</dd>
    </div>
  );
}

export default async function NamePage({ params }: { params: Params }) {
  const { id } = await params;
  const record = await getCasualtyById(id);
  if (!record) notFound();

  // Page-view with referrer + record-specific name_view event.
  await logPageView(`/name/${id}`);
  void logEvent({
    type: "name_view",
    path: `/name/${id}`,
    recordId: id,
  });

  // Per CLAUDE.md: do NOT surface race, ethnic_group, religion,
  // marital_status, casualty_reason, or casualty_circumstances here.
  const homeOfRecord = [record.homeCity, record.homeStateName]
    .filter(Boolean)
    .join(", ");
  const casualtyLocation = [record.casualtyCity, record.casualtyCountry]
    .filter(Boolean)
    .join(", ");

  const personSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: record.fullName,
    url: `${SITE_URL}/name/${id}`,
  };
  if (record.branch) {
    personSchema.affiliation = {
      "@type": "Organization",
      name: record.branch,
    };
  }
  if (record.dateOfBirth) personSchema.birthDate = record.dateOfBirth;
  if (record.dateOfCasualty) personSchema.deathDate = record.dateOfCasualty;
  if (casualtyLocation) {
    personSchema.deathPlace = { "@type": "Place", name: casualtyLocation };
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-16 space-y-8">
      <JsonLd data={personSchema} />

      <header className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-muted">
          Vietnam Veterans Memorial
          {record.panel
            ? ` · Panel ${record.panel} · Line ${record.line ?? "?"}`
            : ""}
        </p>
        <h1 className="font-name text-4xl sm:text-5xl tracking-wide leading-tight">
          {record.fullName}
        </h1>
      </header>

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-sm">
        {record.branch && <Field label="Branch" value={record.branch} />}
        {record.rank && <Field label="Rank" value={record.rank} />}
        {record.occupation && (
          <Field label="Occupation" value={record.occupation} />
        )}
        {record.unit && <Field label="Unit" value={record.unit} />}
        {homeOfRecord && (
          <Field label="Home of record" value={homeOfRecord} />
        )}
        {record.dateOfBirth && (
          <Field label="Date of birth" value={record.dateOfBirth} />
        )}
        {record.dateOfCasualty && (
          <Field label="Date of casualty" value={record.dateOfCasualty} />
        )}
        {casualtyLocation && (
          <Field label="Casualty location" value={casualtyLocation} />
        )}
      </dl>

      <p className="text-sm">
        <a
          href={`/api/out?r=${encodeURIComponent(id)}&from=name`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent underline underline-offset-2 hover:no-underline"
        >
          Search this name on the VVMF Wall of Faces ↗
        </a>
        <span className="block text-xs text-muted mt-1">
          For photographs and remembrances posted by family and friends.
        </span>
      </p>

      <p className="text-xs text-muted">
        Record source: National Archives DCAS Vietnam Conflict Extract Data
        File.
      </p>

      <p>
        <Link
          href="/"
          className="text-sm text-muted hover:text-foreground"
        >
          ← Back to search
        </Link>
      </p>
    </div>
  );
}
