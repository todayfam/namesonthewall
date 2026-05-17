import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { CasualtyRecord } from "./types";
import type { StructuredQuery } from "@/lib/anthropic/parse";
import { structuredQueryIsEmpty } from "@/lib/anthropic/parse";

const SELECT_COLUMNS =
  "id, last_name, first_name, middle_name, full_name, branch, rank, paygrade, occupation_code, occupation, unit, gender, home_city, home_county, home_state_code, home_state_name, home_country, date_of_birth, date_of_casualty, year_of_casualty, casualty_country, casualty_city, casualty_category, hostile, remains_recovered, panel, line, panel_line, race, ethnic_group, religion, marital_status, casualty_reason, casualty_circumstances";

type CasualtyRow = {
  id: string;
  last_name: string;
  first_name: string;
  middle_name: string | null;
  full_name: string;
  branch: string | null;
  rank: string | null;
  paygrade: string | null;
  occupation_code: string | null;
  occupation: string | null;
  unit: string | null;
  gender: string | null;
  home_city: string | null;
  home_county: string | null;
  home_state_code: string | null;
  home_state_name: string | null;
  home_country: string | null;
  date_of_birth: string | null;
  date_of_casualty: string | null;
  year_of_casualty: number | null;
  casualty_country: string | null;
  casualty_city: string | null;
  casualty_category: string | null;
  hostile: boolean | null;
  remains_recovered: boolean | null;
  panel: string | null;
  line: string | null;
  panel_line: string | null;
  race: string | null;
  ethnic_group: string | null;
  religion: string | null;
  marital_status: string | null;
  casualty_reason: string | null;
  casualty_circumstances: string | null;
};

function rowToRecord(row: CasualtyRow): CasualtyRecord {
  return {
    id: row.id,
    lastName: row.last_name,
    firstName: row.first_name,
    middleName: row.middle_name,
    fullName: row.full_name,
    branch: row.branch,
    rank: row.rank,
    paygrade: row.paygrade,
    occupationCode: row.occupation_code,
    occupation: row.occupation,
    unit: row.unit,
    gender: row.gender,
    homeCity: row.home_city,
    homeCounty: row.home_county,
    homeStateCode: row.home_state_code,
    homeStateName: row.home_state_name,
    homeCountry: row.home_country,
    dateOfBirth: row.date_of_birth,
    dateOfCasualty: row.date_of_casualty,
    yearOfCasualty: row.year_of_casualty,
    casualtyCountry: row.casualty_country,
    casualtyCity: row.casualty_city,
    casualtyCategory: row.casualty_category,
    hostile: row.hostile,
    remainsRecovered: row.remains_recovered,
    panel: row.panel,
    line: row.line,
    panelLine: row.panel_line,
    race: row.race,
    ethnicGroup: row.ethnic_group,
    religion: row.religion,
    maritalStatus: row.marital_status,
    casualtyReason: row.casualty_reason,
    casualtyCircumstances: row.casualty_circumstances,
  };
}

export async function getCasualtyById(
  id: string,
): Promise<CasualtyRecord | null> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("casualties")
    .select(SELECT_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  return rowToRecord(data as CasualtyRow);
}

export const PAGE_SIZE = 50;

export type ListPage = {
  records: CasualtyRecord[];
  total: number;
  page: number;
  pageSize: number;
};

function rangeFor(page: number): [number, number] {
  const from = (page - 1) * PAGE_SIZE;
  return [from, from + PAGE_SIZE - 1];
}

function emptyPage(page: number): ListPage {
  return { records: [], total: 0, page, pageSize: PAGE_SIZE };
}

export async function getCasualtiesByState(
  stateCode: string,
  page = 1,
): Promise<ListPage> {
  const supabase = getSupabaseServerClient();
  const [from, to] = rangeFor(page);
  const { data, error, count } = await supabase
    .from("casualties")
    .select(SELECT_COLUMNS, { count: "exact" })
    .eq("home_state_code", stateCode)
    .order("last_name", { ascending: true })
    .order("first_name", { ascending: true })
    .range(from, to);
  if (error || !data) {
    if (error) console.error("getCasualtiesByState:", error.message);
    return emptyPage(page);
  }
  return {
    records: (data as CasualtyRow[]).map(rowToRecord),
    total: count ?? 0,
    page,
    pageSize: PAGE_SIZE,
  };
}

export async function getCasualtiesByYear(
  year: number,
  page = 1,
): Promise<ListPage> {
  const supabase = getSupabaseServerClient();
  const [from, to] = rangeFor(page);
  const { data, error, count } = await supabase
    .from("casualties")
    .select(SELECT_COLUMNS, { count: "exact" })
    .eq("year_of_casualty", year)
    .order("last_name", { ascending: true })
    .order("first_name", { ascending: true })
    .range(from, to);
  if (error || !data) {
    if (error) console.error("getCasualtiesByYear:", error.message);
    return emptyPage(page);
  }
  return {
    records: (data as CasualtyRow[]).map(rowToRecord),
    total: count ?? 0,
    page,
    pageSize: PAGE_SIZE,
  };
}

export async function getCasualtiesByPanel(
  panel: string,
  line: string | null,
  page = 1,
): Promise<ListPage> {
  const supabase = getSupabaseServerClient();
  const [from, to] = rangeFor(page);
  let q = supabase
    .from("casualties")
    .select(SELECT_COLUMNS, { count: "exact" })
    .eq("panel", panel);
  if (line) q = q.eq("line", line);
  const { data, error, count } = await q
    .order("last_name", { ascending: true })
    .order("first_name", { ascending: true })
    .range(from, to);
  if (error || !data) {
    if (error) console.error("getCasualtiesByPanel:", error.message);
    return emptyPage(page);
  }
  return {
    records: (data as CasualtyRow[]).map(rowToRecord),
    total: count ?? 0,
    page,
    pageSize: PAGE_SIZE,
  };
}

export type YearStat = { year: number; deaths: number };
export type BranchStat = { branch: string; deaths: number };
export type StateStat = {
  stateCode: string;
  stateName: string | null;
  deaths: number;
};

export async function getStatsByYear(): Promise<YearStat[]> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("casualties_by_year")
    .select("year, deaths");
  if (error || !data) return [];
  return (data as { year: number; deaths: number }[]).map((r) => ({
    year: r.year,
    deaths: r.deaths,
  }));
}

export async function getStatsByBranch(): Promise<BranchStat[]> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("casualties_by_branch")
    .select("branch, deaths");
  if (error || !data) return [];
  return data as BranchStat[];
}

export async function getStatsByState(): Promise<StateStat[]> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("casualties_by_state")
    .select("state_code, state_name, deaths");
  if (error || !data) return [];
  return (
    data as { state_code: string; state_name: string | null; deaths: number }[]
  ).map((r) => ({
    stateCode: r.state_code,
    stateName: r.state_name,
    deaths: r.deaths,
  }));
}

export async function getStateName(stateCode: string): Promise<string | null> {
  const supabase = getSupabaseServerClient();
  const { data } = await supabase
    .from("casualties")
    .select("home_state_name")
    .eq("home_state_code", stateCode)
    .not("home_state_name", "is", null)
    .limit(1)
    .maybeSingle();
  return (data?.home_state_name as string | undefined) ?? null;
}

// PostgREST `or` uses parens and commas inside; strip those chars from
// user-supplied strings defensively. Also strip percents to keep ilike sane.
function safeForIlike(t: string): string {
  return t.replace(/[(),%*]/g, "").trim();
}

function nameOrCondition(parsed: StructuredQuery): string | null {
  const conditions: string[] = [];
  for (const raw of parsed.nameHints) {
    const t = safeForIlike(raw);
    if (!t || t.length < 2) continue;
    conditions.push(`full_name.ilike.%${t}%`);
  }
  if (parsed.unitHint) {
    const u = safeForIlike(parsed.unitHint);
    if (u) conditions.push(`unit.ilike.%${u}%`);
  }
  return conditions.length ? conditions.join(",") : null;
}

// Bigger pool than the typical "top 20" RAG default: when the user only
// provides a common first name + state + branch (e.g. "Jim from MI in the
// Army") we routinely have 100+ candidates and the right answer can sit
// anywhere in that pool. Better to send Claude more rows and let it rank.
const LIMIT = 100;

// Supabase JS chains return different builder types depending on which
// methods you've called (FilterBuilder vs QueryBuilder), and they don't
// compose cleanly through generic helpers. `any` here lets us share
// buildFilters across attempts without a wall of generics.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type QB = any;

const RACE_PATTERNS: Record<string, string> = {
  black: "%BLACK%",
  white: "%WHITE%",
  asian: "%ASIAN%",
  indian: "%INDIAN%",
};
const RELIGION_PATTERNS: Record<string, string> = {
  catholic: "%CATHOLIC%",
  baptist: "%BAPTIST%",
  lutheran: "%LUTHERAN%",
  methodist: "%METHODIST%",
  jewish: "%JEWISH%",
  mormon: "%MORMON%",
  episcopal: "%EPISCOPAL%",
};
const ETHNIC_PATTERNS: Record<string, string> = {
  hispanic: "%HISPANIC%",
  filipino: "%FILIPINO%",
};
const COUNTRY_PATTERNS: Record<string, string> = {
  vietnam: "%VIETNAM%",
  cambodia: "%CAMBODIA%",
  laos: "%LAOS%",
  thailand: "%THAILAND%",
};
const CATEGORY_PATTERNS: Record<string, string> = {
  kia: "%KILLED IN ACTION%",
  mia: "%MISSING%",
  pow: "%CAPTURED%",
  non_hostile: "%NON-HOSTILE%",
};

// Smart prefilter that uses the AI-parsed structured query to narrow the
// candidate pool. Hard filters (state, branch, year, race, religion, etc.)
// are always applied — if the user said "Catholic", dropping the catholic
// filter changes the answer. Soft filters (city, unit hint) get progressively
// dropped if the strict query returns nothing.
export async function prefilterCandidates(
  parsed: StructuredQuery,
): Promise<CasualtyRecord[]> {
  if (structuredQueryIsEmpty(parsed)) return [];

  const supabase = getSupabaseServerClient();
  const nameOr = nameOrCondition(parsed);
  const cityValue = parsed.city ? safeForIlike(parsed.city) : null;
  const casualtyCityValue = parsed.casualtyCity
    ? safeForIlike(parsed.casualtyCity)
    : null;

  // Apply every hard filter (state, branch, year, demographics, casualty
  // circumstances, panel/line) plus optional soft filters depending on
  // the dropSoft array. Soft = filters that often miss because DCAS uses
  // different spellings/codings than the user (city names, unit names,
  // casualty-city names).
  type SoftFilter = "city" | "unit" | "casualty_city";
  const buildFilters = (q: QB, opts: { dropSoft: SoftFilter[] }): QB => {
    let r = q;
    if (parsed.stateCode) r = r.eq("home_state_code", parsed.stateCode);
    if (parsed.branch) r = r.eq("branch", parsed.branch);
    if (parsed.year) r = r.eq("year_of_casualty", parsed.year);
    if (parsed.rank) r = r.ilike("rank", `%${safeForIlike(parsed.rank)}%`);
    if (parsed.gender) r = r.eq("gender", parsed.gender);
    if (parsed.birthYear) {
      r = r
        .gte("date_of_birth", `${parsed.birthYear}-01-01`)
        .lte("date_of_birth", `${parsed.birthYear}-12-31`);
    }

    // Demographic ilike filters.
    const racePat = parsed.race ? RACE_PATTERNS[parsed.race] : null;
    if (racePat) r = r.ilike("race", racePat);
    const relPat = parsed.religion ? RELIGION_PATTERNS[parsed.religion] : null;
    if (relPat) r = r.ilike("religion", relPat);
    const ethPat = parsed.ethnicGroup
      ? ETHNIC_PATTERNS[parsed.ethnicGroup]
      : null;
    if (ethPat) r = r.ilike("ethnic_group", ethPat);
    if (parsed.maritalStatus === "single") {
      r = r.ilike("marital_status", "%NEVER%");
    } else if (parsed.maritalStatus === "married") {
      r = r.ilike("marital_status", "MARRIED");
    } else if (parsed.maritalStatus === "separated") {
      // matches WIDOWED / DIVORCED — not the marital code itself, but the
      // closest DCAS taxonomy entries
      r = r.or("marital_status.ilike.%WIDOW%,marital_status.ilike.%DIVORC%");
    }

    // Casualty circumstance filters.
    const countryPat = parsed.casualtyCountry
      ? COUNTRY_PATTERNS[parsed.casualtyCountry]
      : null;
    if (countryPat) r = r.ilike("casualty_country", countryPat);
    if (casualtyCityValue && !opts.dropSoft.includes("casualty_city")) {
      r = r.ilike("casualty_city", `%${casualtyCityValue}%`);
    }
    const catPat = parsed.casualtyCategory
      ? CATEGORY_PATTERNS[parsed.casualtyCategory]
      : null;
    if (catPat) r = r.ilike("casualty_category", catPat);
    if (parsed.hostile !== null) r = r.eq("hostile", parsed.hostile);

    // Memorial location.
    if (parsed.panel) r = r.eq("panel", parsed.panel.toUpperCase());
    if (parsed.line) {
      // DCAS lines are zero-padded ("014"). Try both forms.
      const padded = parsed.line.padStart(3, "0");
      r = r.or(`line.eq.${parsed.line},line.eq.${padded}`);
    }

    // Occupation: ilike on occupation field.
    if (parsed.occupation) {
      r = r.ilike("occupation", `%${safeForIlike(parsed.occupation)}%`);
    }

    // Soft filters — applied unless dropped in fallback attempts.
    if (cityValue && !opts.dropSoft.includes("city")) {
      r = r.ilike("home_city", `%${cityValue}%`);
    }
    if (parsed.unitHint && !opts.dropSoft.includes("unit")) {
      const u = safeForIlike(parsed.unitHint);
      if (u) r = r.ilike("unit", `%${u}%`);
    }

    return r;
  };

  // We always order by last_name (alphabetical roll) and cap at LIMIT.
  const finish = async (q: QB) => {
    const r = await q
      .order("last_name", { ascending: true })
      .order("first_name", { ascending: true })
      .limit(LIMIT);
    if (r.error) {
      console.error("prefilter:", r.error.message);
      return [];
    }
    return r.data ? (r.data as CasualtyRow[]).map(rowToRecord) : [];
  };

  // Attempt 1: name OR + everything.
  if (nameOr) {
    const q1 = buildFilters(
      supabase.from("casualties").select(SELECT_COLUMNS).or(nameOr),
      { dropSoft: [] },
    );
    const rows = await finish(q1);
    if (rows.length > 0) return rows;

    // Attempt 2: drop city (DCAS hometown spelling often varies).
    if (cityValue) {
      const q2 = buildFilters(
        supabase.from("casualties").select(SELECT_COLUMNS).or(nameOr),
        { dropSoft: ["city"] },
      );
      const rows2 = await finish(q2);
      if (rows2.length > 0) return rows2;
    }

    // Attempt 3: drop casualty city too (DCAS city-of-death often coded
    // by province rather than the colloquial battle name).
    if (casualtyCityValue) {
      const q3 = buildFilters(
        supabase.from("casualties").select(SELECT_COLUMNS).or(nameOr),
        { dropSoft: ["city", "casualty_city"] },
      );
      const rows3 = await finish(q3);
      if (rows3.length > 0) return rows3;
    }

    // Attempt 4: drop unit hint as well.
    if (cityValue || parsed.unitHint || casualtyCityValue) {
      const q4 = buildFilters(
        supabase.from("casualties").select(SELECT_COLUMNS).or(nameOr),
        { dropSoft: ["city", "unit", "casualty_city"] },
      );
      const rows4 = await finish(q4);
      if (rows4.length > 0) return rows4;
    }

    // Attempt 5: name OR alone, no hard filters either.
    const r5 = await supabase
      .from("casualties")
      .select(SELECT_COLUMNS)
      .or(nameOr)
      .order("last_name", { ascending: true })
      .order("first_name", { ascending: true })
      .limit(LIMIT);
    if (!r5.error && r5.data && r5.data.length > 0) {
      return (r5.data as CasualtyRow[]).map(rowToRecord);
    }
  }

  // No name hints — use the structured filters alone.
  const q6 = buildFilters(
    supabase.from("casualties").select(SELECT_COLUMNS),
    { dropSoft: [] },
  );
  const rows6 = await finish(q6);
  if (rows6.length > 0) return rows6;

  if (cityValue || parsed.unitHint || casualtyCityValue) {
    const q7 = buildFilters(
      supabase.from("casualties").select(SELECT_COLUMNS),
      { dropSoft: ["city", "unit", "casualty_city"] },
    );
    const rows7 = await finish(q7);
    if (rows7.length > 0) return rows7;
  }

  return [];
}
