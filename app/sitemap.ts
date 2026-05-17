import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/metadata";
import { getSupabaseServerClient } from "@/lib/supabase/server";

// Google caps a single sitemap.xml at 50,000 URLs. We have 58,220 name
// pages, so we split: sitemap 0 holds static + state + year pages; the
// remaining sitemaps hold name pages in 25,000-URL batches. Next.js
// automatically generates a sitemap index that references them.
const NAMES_PER_SITEMAP = 25_000;

export async function generateSitemaps() {
  const supabase = getSupabaseServerClient();
  const { count } = await supabase
    .from("casualties")
    .select("*", { count: "exact", head: true });
  const total = count ?? 0;
  const nameShards = Math.max(1, Math.ceil(total / NAMES_PER_SITEMAP));
  // id 0 = static. ids 1..nameShards = name-page batches.
  return Array.from({ length: nameShards + 1 }, (_, i) => ({ id: i }));
}

export default async function sitemap({
  id,
}: {
  id: number;
}): Promise<MetadataRoute.Sitemap> {
  if (id === 0) return buildStaticSitemap();
  return buildNamesSitemap(id - 1);
}

async function buildStaticSitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();
  const supabase = getSupabaseServerClient();

  const entries: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/stats`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.7,
    },
  ];

  // One URL per home-of-record state code (US states + territories +
  // foreign country codes used in DCAS).
  const { data: states } = await supabase
    .from("casualties_by_state")
    .select("state_code");
  if (states) {
    for (const s of states as { state_code: string }[]) {
      entries.push({
        url: `${SITE_URL}/state/${s.state_code.toLowerCase()}`,
        lastModified,
        changeFrequency: "yearly",
        priority: 0.6,
      });
    }
  }

  // One URL per year of casualty (DCAS spans 1956–2006; almost all in
  // 1965–1972 but every year that has at least one casualty is listed).
  const { data: years } = await supabase
    .from("casualties_by_year")
    .select("year");
  if (years) {
    for (const y of years as { year: number }[]) {
      entries.push({
        url: `${SITE_URL}/year/${y.year}`,
        lastModified,
        changeFrequency: "yearly",
        priority: 0.6,
      });
    }
  }

  return entries;
}

// Supabase / PostgREST caps a single response at 1,000 rows by default,
// so we paginate inside each sitemap shard to actually fill it.
const SUPABASE_PAGE_SIZE = 1000;

async function buildNamesSitemap(
  batchIndex: number,
): Promise<MetadataRoute.Sitemap> {
  const supabase = getSupabaseServerClient();
  const shardStart = batchIndex * NAMES_PER_SITEMAP;
  const shardEnd = shardStart + NAMES_PER_SITEMAP - 1;

  const ids: string[] = [];
  for (
    let offset = shardStart;
    offset <= shardEnd;
    offset += SUPABASE_PAGE_SIZE
  ) {
    const upper = Math.min(offset + SUPABASE_PAGE_SIZE - 1, shardEnd);
    const { data } = await supabase
      .from("casualties")
      .select("id")
      .order("id", { ascending: true })
      .range(offset, upper);
    if (!data || data.length === 0) break;
    for (const row of data as { id: string }[]) ids.push(row.id);
    if (data.length < SUPABASE_PAGE_SIZE) break;
  }

  const lastModified = new Date();
  return ids.map((id) => ({
    url: `${SITE_URL}/name/${id}`,
    lastModified,
    changeFrequency: "yearly",
    priority: 0.5,
  }));
}
