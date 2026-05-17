# CLAUDE.md

This file gives Claude Code the context it needs to work in this repo.

## What this is

A public, free, no-login informational site for finding names on the Vietnam
Veterans Memorial Wall in Washington, D.C. Users describe what they remember
about a service member (nicknames, hometown area, rough date, branch); the
site uses the Anthropic API to rank likely matches against the National
Archives DCAS dataset (~58,220 casualties) and deep-links to the official
VVMF "Wall of Faces" profile. Also shows aggregate visualizations of the data.

This site is not affiliated with VVMF or the National Park Service.

## Tone constraints (these apply to all UI copy and content)

- Memorial, not product. No marketing language, no exclamation points,
  no "Get started!", no growth-hack CTAs.
- Restrained typography. Off-black background, generous whitespace,
  serif for names (Optima-style if available).
- Never editorialize about the war, individual service members, or causes
  of death. Present facts; let users draw conclusions.
- Photos and personal stories belong on VVMF, not here. Deep-link out.

## Stack

- Frontend: Next.js (App Router), TypeScript, Tailwind
- Database: Supabase (Postgres) with `pg_trgm` for fuzzy name search
- Charts: Recharts
- AI: Anthropic API (`@anthropic-ai/sdk`), Haiku 4.5 by default
- Deployment: Vercel (Pro), spend cap enabled
- Rate limiting + result cache: Upstash Redis

## Where things live

- `app/` — routes: `/` (search), `/name/[id]`, `/stats`, `/about`,
  `/panel/[panel-line]`, `/state/[state]`, `/year/[year]`
- `app/api/search/` — AI-ranked search endpoint
- `lib/dcas/` — DCAS data loaders and query helpers
- `lib/anthropic/` — Anthropic client + prompt builders
- `lib/seo/` — JsonLd component and metadata helpers
- `supabase/migrations/` — SQL migrations
- `scripts/import-dcas.ts` — one-time import of NARA DCAS CSV
- `docs/` — longer reference (read on demand)

## Commands

- `pnpm dev` — local dev
- `pnpm build` — production build (run before declaring work done)
- `pnpm lint` — ESLint + TS check
- `pnpm import:dcas` — run the DCAS importer locally

## Universal conventions

- Mobile-first. Design and test at narrow widths first; scale up with Tailwind
  breakpoints (`sm:`, `md:`, `lg:`). No hover-only interactions. Tap targets
  ≥44px. No horizontal scroll on any viewport ≥320px.
- TypeScript strict. No `any` without a comment.
- Server components by default; `"use client"` only when needed.
- Never expose the Supabase service role key to the browser.
- Every result row in the UI must include a link to the VVMF Wall of Faces.
  VVMF runs a client-side SPA with no stable per-record URLs (every slug
  returns HTTP 200 with a 404 body), so we link to the landing page
  (`https://www.vvmf.org/Wall-of-Faces/`) and instruct the visitor to search
  by name there. The link constant lives in `lib/dcas/vvmf.ts`.

## My working preferences

- No preamble or postamble around code blocks. Output the code, stop.
- Prompts you generate for me to paste must be complete and self-contained.
- SQL output goes as a single paste-ready block for the Supabase SQL editor.
- Complete the full task batch before pausing — don't stop between files
  for confirmation unless something is genuinely ambiguous.

## Privacy and scope boundaries (do not cross)

- This project covers deceased service members only — the public DCAS file.
- Never build features that look up, identify, or aggregate data on living
  veterans. Their service records are protected and not ours to surface.
- Do not scrape Wall of Faces photos. Deep-link instead.

## Sensitive fields: matching signal, not public surface

DCAS includes race, ethnic group, religion, marital status, gender, and
the casualty-circumstance fields (`casualty_category`, `casualty_reason`,
`casualty_circumstances`, `hostile`). These columns ARE imported, ARE
extracted by the AI parser when the user mentions them, and ARE used as
filters and ranking signal — they're load-bearing when a visitor types a
description like "Black Catholic Marine from Detroit who died in a
helicopter crash."

But they MUST NOT appear on any user-facing surface:
- Not in the rendered casualty profile pages (`/name/[id]`).
- Not in the AI's `reasoning` string returned to the client.
- Not in stats pages, aggregate visualizations, JSON-LD, or social metadata.

Specifically NEVER cite in `reasoning`: race, ethnicity, religion, marital
status, casualty_category (e.g. "killed in action"), the hostile flag,
casualty_reason (e.g. "small arms fire"), or casualty_circumstances.

The visible record set is: name, branch, rank, occupation, unit, hometown
(city/state), dates, panel/line, and casualty location (city + country).

## When you need more context

- For the DCAS schema and field meanings: read `docs/schema.md`.
- For the AI ranking prompt and JSON contract: read `docs/ranking.md`.
- For the data attribution / disclaimer copy: read `docs/about.md`.
- For per-route SEO schema and metadata patterns: read `docs/seo.md`.

<important if="you are writing or modifying SQL">
- Use Supabase migrations in `supabase/migrations/`.
- Confirm RLS is enabled on every new table. Public read is fine; no writes from anon.
- Output SQL as a single paste-ready block.
</important>

<important if="you are calling the Anthropic API">
- Default to `claude-haiku-4-5-20251001`.
- Two-stage pipeline: SQL prefilter to top ~20 candidates, then Claude reranks with
  `{record_id, confidence_bucket, reasoning}` JSON, where confidence_bucket is
  one of: "strong", "possible", "weak".
- Always wrap in try/catch. On API error, fall back to plain SQL results.
- Cache results in Upstash by normalized query hash, 24h TTL.
</important>

<important if="you are writing user-facing copy">
- Read the tone constraints at the top of this file.
- When in doubt about wording, leave a `// TODO: copy review` and move on.
  Do not invent emotional or evocative language.
</important>

<important if="you are creating or modifying a page route">
- Server-render by default. No client-only pages.
- Every page exports Next.js `metadata` with title, description, and canonical URL.
- Title format: "[Specific topic] — Names on the Wall" (max ~60 chars).
- Description: one declarative sentence stating what the page is (max ~155 chars).
- Pages with structured data must include JSON-LD via `<script type="application/ld+json">`.
  See `docs/seo.md` for which schema type per route.
- No popups, modals on load, or anything that obscures content for first paint.
- First 1–2 sentences of each page must answer the page's question directly
  (AI Overview optimization).
</important>
