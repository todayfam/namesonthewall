import Link from "next/link";
import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/seo/metadata";

export const metadata: Metadata = {
  title: `Not found — ${SITE_NAME}`,
  description: "The page you were looking for isn't here.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-20 sm:py-28 space-y-6 text-center">
      <p className="text-xs uppercase tracking-widest text-muted">404</p>
      <h1 className="font-name text-3xl sm:text-4xl tracking-wide">
        This page isn&apos;t here.
      </h1>
      <p className="text-base leading-relaxed text-foreground/80">
        It may have moved, or it never existed. Try the search to find a name.
      </p>
      <div className="pt-2 text-sm space-x-6">
        <Link
          href="/"
          className="text-accent underline underline-offset-2 hover:no-underline"
        >
          Search by name
        </Link>
        <Link
          href="/about"
          className="text-muted underline underline-offset-2 hover:text-foreground"
        >
          About this site
        </Link>
      </div>
    </div>
  );
}
