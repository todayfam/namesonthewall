import Link from "next/link";
import { pageMetadata } from "@/lib/seo/metadata";
import { logPageView } from "@/lib/events/page-view";

export const metadata = pageMetadata({
  topic: "About",
  description:
    "About this site, its data sources, its scope, and how to report a correction.",
  path: "/about",
});

function Section({
  heading,
  children,
}: {
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h2 className="font-name text-xl sm:text-2xl tracking-wide">{heading}</h2>
      <div className="space-y-3 text-base leading-relaxed text-foreground/90">
        {children}
      </div>
    </section>
  );
}

export default async function AboutPage() {
  await logPageView("/about");
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-16 space-y-10">
      <header className="space-y-3">
        <h1 className="font-name text-3xl sm:text-4xl tracking-wide">About</h1>
        <p className="text-base leading-relaxed text-foreground/90">
          Names on the Wall is a free, no-login reference for finding the
          names of American service members commemorated on the Vietnam
          Veterans Memorial in Washington, D.C.
        </p>
      </header>

      <Section heading="What this site does">
        <p>
          You can describe what you remember about someone — a name, a
          hometown, a unit, a rough date, a branch of service — and the site
          searches the public National Archives record for likely matches.
          Each result links to the{" "}
          <a
            href="https://www.vvmf.org/Wall-of-Faces/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            VVMF Wall of Faces
          </a>
          , where you can search by name to find photographs and personal
          remembrances posted by family and friends.
        </p>
        <p>
          Aggregate views are also available:{" "}
          <Link href="/stats" className="underline underline-offset-2">
            statistics
          </Link>{" "}
          by year, branch, and home of record.
        </p>
      </Section>

      <Section heading="Data source">
        <p>
          The underlying data is the Vietnam Conflict Extract Data File from
          the National Archives Defense Casualty Analysis System (DCAS), a
          public-domain record. The file is frozen as of April 29, 2008. The
          version used here is the Excel reissue maintained by{" "}
          <a
            href="https://library.duke.edu/data/sources/dcas-casualties"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            Duke University Libraries
          </a>
          , which preserves all fields and includes panel and line locations
          for each name as inscribed on the memorial.
        </p>
        <p className="text-sm text-muted">
          Canonical NARA record:{" "}
          <a
            href="https://catalog.archives.gov/id/2240992"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            catalog.archives.gov/id/2240992
          </a>
        </p>
      </Section>

      <Section heading="About the count">
        <p>
          The DCAS file contains 58,220 records. The Vietnam Veterans
          Memorial Fund lists more than 58,281 names today, having added
          names after later determinations. The wall itself has been amended
          in person over the years. The two counts do not match exactly, and
          this site reflects the DCAS file as it stands.
        </p>
      </Section>

      <Section heading="Not affiliated">
        <p>
          This site is not affiliated with the Vietnam Veterans Memorial
          Fund or the National Park Service. Photographs and personal
          remembrances belong on the Wall of Faces. We link to its landing
          page so you can search by name there. For the official memorial
          and its associated organizations:
        </p>
        <ul className="list-disc pl-5 space-y-1 text-sm">
          <li>
            Vietnam Veterans Memorial Fund —{" "}
            <a
              href="https://www.vvmf.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
            >
              vvmf.org
            </a>
          </li>
          <li>
            The Wall of Faces —{" "}
            <a
              href="https://www.vvmf.org/Wall-of-Faces/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
            >
              vvmf.org/Wall-of-Faces
            </a>
          </li>
          <li>
            National Park Service · Vietnam Veterans Memorial —{" "}
            <a
              href="https://www.nps.gov/vive/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
            >
              nps.gov/vive
            </a>
          </li>
        </ul>
      </Section>

      <Section heading="Scope">
        <p>
          This site covers deceased service members only, as recorded in the
          public DCAS file. It does not look up, identify, or aggregate data
          on living veterans.
        </p>
      </Section>

      <Section heading="Privacy">
        <p>
          The site is read-only and does not require login. It does not set
          cookies and does not use third-party tracking. Aggregate counts
          of activity (page views, searches, clicks) are recorded
          server-side for the operator&apos;s view of how the site is used;
          search query text is stored only as a short cryptographic hash,
          not as readable text. Search queries are sent to Anthropic&apos;s
          API for ranking and are not retained beyond a short cache window.
        </p>
      </Section>
    </div>
  );
}
