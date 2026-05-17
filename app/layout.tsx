import type { Metadata } from "next";
import Link from "next/link";
import { Inter, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { SITE_NAME, SITE_URL } from "@/lib/seo/metadata";
import { BackgroundVideo } from "./BackgroundVideo";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  weight: ["500"],
  subsets: ["latin"],
  variable: "--font-cormorant",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s — ${SITE_NAME}`,
  },
  description:
    "A free, no-login reference for finding names on the Vietnam Veterans Memorial Wall.",
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${cormorant.variable} h-full`}
    >
      <body className="min-h-full flex flex-col text-foreground">
        {/* Background flag video, rendered by a client component so we can
            set playbackRate=1/3 for a gentler wave. Hidden for visitors
            who prefer reduced motion (see globals.css). */}
        <BackgroundVideo />
        <header className="border-b border-rule">
          <div className="mx-auto w-full max-w-3xl px-4 py-5 flex items-baseline justify-between gap-4">
            <Link
              href="/"
              className="font-name text-xl tracking-wide text-foreground"
            >
              Names on the Wall
            </Link>
            <nav className="flex items-baseline gap-5 text-sm text-muted">
              <Link href="/stats" className="hover:text-foreground">
                Stats
              </Link>
              <Link href="/about" className="hover:text-foreground">
                About
              </Link>
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-rule mt-16">
          <div className="mx-auto w-full max-w-3xl px-4 py-8 text-xs text-muted leading-relaxed">
            <p>
              Data: National Archives DCAS (public domain). Not affiliated with
              the Vietnam Veterans Memorial Fund or the National Park Service.
            </p>
            <p className="mt-2">
              Photographs and personal remembrances are hosted by the VVMF
              Wall of Faces. We link to the Wall of Faces directly; you can
              search there by name to find each person&apos;s profile.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
