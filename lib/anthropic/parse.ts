import { getAnthropicClient, RANKING_MODEL } from "./client";
import { estimateCostCents } from "./pricing";
import { recordSpend } from "@/lib/cache/spend";

export type Branch =
  | "ARMY"
  | "MARINE CORPS"
  | "AIR FORCE"
  | "NAVY"
  | "COAST GUARD";

export type StructuredQuery = {
  /** First/last/middle/nickname tokens, lowercased. Nicknames are expanded. */
  nameHints: string[];
  /** Two-letter US state code if confidently inferable. */
  stateCode: string | null;
  /** Canonical DCAS branch label, or null. */
  branch: Branch | null;
  /** Four-digit year of casualty (1956–2006), or null. */
  year: number | null;
  /** Hometown city if mentioned. */
  city: string | null;
  /** Any specific unit info (e.g. "1st Cavalry"). */
  unitHint: string | null;
  /** Rank in DCAS short form ("SGT", "PFC", "CAPT") or generic. */
  rank: string | null;
  /** Occupation / MOS as a generic English keyword (e.g. "infantryman"). */
  occupation: string | null;
  /** Four-digit year of birth if stated or inferable. */
  birthYear: number | null;
  /** Race keyword: "white" | "black" | "asian" | "indian" | etc. */
  race: string | null;
  /** Religion keyword: "catholic" | "baptist" | "jewish" | etc. */
  religion: string | null;
  /** Ethnic group keyword: "hispanic" | "filipino" | etc. */
  ethnicGroup: string | null;
  /** Marital status keyword: "married" | "single". */
  maritalStatus: string | null;
  /** Gender: "M" | "F" (rare; almost all entries are M). */
  gender: "M" | "F" | null;
  /** Country of death: "vietnam" | "cambodia" | "laos" | etc. */
  casualtyCountry: string | null;
  /** Specific casualty location (Khe Sanh, Saigon, Hue, etc.). */
  casualtyCity: string | null;
  /** Casualty category keyword: "kia" | "mia" | "pow" | "non_hostile". */
  casualtyCategory: string | null;
  /** true if combat death, false if non-combat, null if unspecified. */
  hostile: boolean | null;
  /** Memorial panel designation (e.g. "63W"). */
  panel: string | null;
  /** Memorial line number on a panel (e.g. "014"). */
  line: string | null;
};

const VALID_BRANCHES: Branch[] = [
  "ARMY",
  "MARINE CORPS",
  "AIR FORCE",
  "NAVY",
  "COAST GUARD",
];

const SYSTEM_PROMPT = `You are a search-query interpreter for a Vietnam Veterans Memorial reference site. The dataset is the National Archives DCAS file: 58,220 American service members who died in the Vietnam War (records span 1956–2006, with the bulk in 1965–1972).

You will receive a free-text description of someone the user is trying to find. Extract a structured search filter as JSON. The filter is fed to a database query, so be liberal with extraction. The user's primary goal is FINDING their person — use every signal available, including race, religion, marital status, and circumstance of death, when they offer one. None of these are "off limits" for searching.

Return JSON in this EXACT shape, with no other text before or after:

{
  "nameHints": string[],
  "stateCode": string | null,
  "branch": "ARMY" | "MARINE CORPS" | "AIR FORCE" | "NAVY" | "COAST GUARD" | null,
  "year": number | null,
  "city": string | null,
  "unitHint": string | null,
  "rank": string | null,
  "occupation": string | null,
  "birthYear": number | null,
  "race": string | null,
  "religion": string | null,
  "ethnicGroup": string | null,
  "maritalStatus": string | null,
  "gender": "M" | "F" | null,
  "casualtyCountry": string | null,
  "casualtyCity": string | null,
  "casualtyCategory": string | null,
  "hostile": boolean | null,
  "panel": string | null,
  "line": string | null
}

FIELD RULES:

- nameHints: every name token the user mentioned (first, last, middle), lowercased, plus EXPANDED nicknames. If "jimmy", include ["jimmy","james","jim","jimmie"]. If "bill", include ["bill","william","billy"]. Same for: bob/robert/bobby, dick/richard/rich/rick, tony/anthony, mike/michael, jack/john/johnny, joe/joseph, dave/david, chuck/charles/charlie, hank/henry, ed/edward/eddie, frank/francis/franklin, larry/lawrence, harry/harold, ron/ronald/ronnie, don/donald, pat/patrick, art/arthur, al/albert/alfred, sam/samuel, ben/benjamin, dan/daniel/danny, tom/thomas/tommy, walt/walter, gus/gustav. Empty array if no name was given.

- stateCode: USPS two-letter code if a state can be inferred ("Michigan"→"MI", "ohio"→"OH"). Accept abbreviations. Null otherwise.

- branch: canonical label. "marine"/"marines"/"USMC"→"MARINE CORPS". "USAF"/"airforce"/"AF"→"AIR FORCE". "USN"/"sailor"→"NAVY". "USCG"→"COAST GUARD". Null otherwise.

- year: four-digit year (1956–2006). "around 1968"→1968. "Tet"/"Tet Offensive"→1968. "Easter offensive"→1972. Null otherwise.

- city: hometown city. Capitalize as written. Null otherwise.

- unitHint: any unit info ("1st Cavalry", "USS Enterprise", "101st Airborne"). Null otherwise.

- rank: DCAS short code if recognizable. "Sergeant"→"SGT", "Lieutenant"→"LT", "Captain"→"CAPT", "Major"→"MAJ", "Colonel"→"COL", "Corporal"→"CPL", "Private"→"PVT", "Private First Class"/"PFC"→"PFC", "Specialist"/"SP4"/"E-4"→"SP4", "Sergeant First Class"→"SFC", "Lance Corporal"→"LCPL". If unsure of code, leave the user-supplied word as-is. Null otherwise.

- occupation: generic English keyword. "infantry"/"infantryman"→"infantryman". "medic"→"medic". "pilot"→"pilot". "radio operator"/"RTO"→"radio". "machine gunner"→"gunner". Null otherwise.

- birthYear: 4-digit year of birth if explicit ("born 1947") or computable from age ("turned 20 in 1968"→1948). Null otherwise.

- race: lowercase. "Black"/"African American"→"black". "white"/"Caucasian"→"white". "Asian"→"asian". "Native American"/"American Indian"→"indian". Null otherwise.

- religion: lowercase. "Catholic"→"catholic". "Baptist"→"baptist". "Lutheran"→"lutheran". "Methodist"→"methodist". "Jewish"→"jewish". "Mormon"→"mormon". "Episcopal"→"episcopal". Null otherwise.

- ethnicGroup: lowercase. "Hispanic"/"Latino"/"Mexican"/"Puerto Rican"/"Cuban"→"hispanic". "Filipino"→"filipino". Null otherwise.

- maritalStatus: lowercase. "married"/"newlywed"/"husband"/"had a wife"→"married". "single"/"never married"/"bachelor"→"single". "widowed"/"divorced"→"separated". Null otherwise.

- gender: "M" or "F". Only set if explicitly stated or strongly implied ("she", "the only woman in his unit"). Default null.

- casualtyCountry: lowercase. "Vietnam"/"Nam"/"in country"→"vietnam". "Cambodia"→"cambodia". "Laos"→"laos". "Thailand"→"thailand". Null otherwise.

- casualtyCity: specific place of death as written. "Khe Sanh", "Saigon", "Hue", "Da Nang", "Quang Tri", "Ia Drang". Null otherwise.

- casualtyCategory: lowercase keyword. "killed in action"/"KIA"/"died in combat"→"kia". "missing in action"/"MIA"→"mia". "POW"/"prisoner of war"/"captured"→"pow". "accident"/"non-combat"/"died of illness"→"non_hostile". Null otherwise.

- hostile: true if user describes a combat death ("in combat", "in battle", "killed in action", "ambushed"). false if non-combat ("accident", "illness", "died in his sleep", "drowned in a swimming pool"). null otherwise.

- panel: memorial panel code if mentioned (e.g. "panel 63W", "the east wall panel 12"). Return just the code: "63W". Null otherwise.

- line: line number on a panel if mentioned. Plain digits: "14". Null otherwise.

Be liberal with nameHints (expand every nickname). Be conservative with everything else — only set a field when the user clearly said something that maps to it. When in doubt, leave it null and let downstream ranking handle the nuance.

Output ONLY the JSON object.`;

function emptyQuery(): StructuredQuery {
  return {
    nameHints: [],
    stateCode: null,
    branch: null,
    year: null,
    city: null,
    unitHint: null,
    rank: null,
    occupation: null,
    birthYear: null,
    race: null,
    religion: null,
    ethnicGroup: null,
    maritalStatus: null,
    gender: null,
    casualtyCountry: null,
    casualtyCity: null,
    casualtyCategory: null,
    hostile: null,
    panel: null,
    line: null,
  };
}

function extractJsonObject(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    // fall through
  }
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

function asTrimmedString(v: unknown, max = 60): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (!t || t.length > max) return null;
  return t;
}

function asLowercaseKeyword(v: unknown): string | null {
  const s = asTrimmedString(v, 40);
  return s ? s.toLowerCase() : null;
}

function asInteger(v: unknown, min: number, max: number): number | null {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  const n = Math.trunc(v);
  return n >= min && n <= max ? n : null;
}

function validate(x: unknown): StructuredQuery {
  if (!x || typeof x !== "object") return emptyQuery();
  const r = x as Record<string, unknown>;

  const nameHints = Array.isArray(r.nameHints)
    ? Array.from(
        new Set(
          r.nameHints
            .filter((n): n is string => typeof n === "string")
            .map((n) => n.trim().toLowerCase())
            .filter((n) => n.length >= 2 && n.length <= 40),
        ),
      ).slice(0, 12)
    : [];

  const stateCode =
    typeof r.stateCode === "string" && /^[A-Za-z]{2}$/.test(r.stateCode)
      ? r.stateCode.toUpperCase()
      : null;

  const branch =
    typeof r.branch === "string" &&
    (VALID_BRANCHES as string[]).includes(r.branch)
      ? (r.branch as Branch)
      : null;

  const gender =
    r.gender === "M" || r.gender === "F" ? (r.gender as "M" | "F") : null;

  const hostile =
    typeof r.hostile === "boolean" ? r.hostile : null;

  return {
    nameHints,
    stateCode,
    branch,
    year: asInteger(r.year, 1956, 2006),
    city: asTrimmedString(r.city),
    unitHint: asTrimmedString(r.unitHint),
    rank: asTrimmedString(r.rank, 20),
    occupation: asLowercaseKeyword(r.occupation),
    birthYear: asInteger(r.birthYear, 1900, 1990),
    race: asLowercaseKeyword(r.race),
    religion: asLowercaseKeyword(r.religion),
    ethnicGroup: asLowercaseKeyword(r.ethnicGroup),
    maritalStatus: asLowercaseKeyword(r.maritalStatus),
    gender,
    casualtyCountry: asLowercaseKeyword(r.casualtyCountry),
    casualtyCity: asTrimmedString(r.casualtyCity),
    casualtyCategory: asLowercaseKeyword(r.casualtyCategory),
    hostile,
    panel: asTrimmedString(r.panel, 10),
    line: asTrimmedString(r.line, 10),
  };
}

export function structuredQueryIsEmpty(q: StructuredQuery): boolean {
  return (
    q.nameHints.length === 0 &&
    q.stateCode === null &&
    q.branch === null &&
    q.year === null &&
    q.city === null &&
    q.unitHint === null &&
    q.rank === null &&
    q.occupation === null &&
    q.birthYear === null &&
    q.race === null &&
    q.religion === null &&
    q.ethnicGroup === null &&
    q.maritalStatus === null &&
    q.gender === null &&
    q.casualtyCountry === null &&
    q.casualtyCity === null &&
    q.casualtyCategory === null &&
    q.hostile === null &&
    q.panel === null &&
    q.line === null
  );
}

export async function parseQuery(query: string): Promise<StructuredQuery> {
  const client = getAnthropicClient();
  const response = await client.messages.create({
    model: RANKING_MODEL,
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: query }],
  });

  void recordSpend(
    estimateCostCents(
      response.usage?.input_tokens ?? 0,
      response.usage?.output_tokens ?? 0,
    ),
  );

  const block = response.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") return emptyQuery();
  const parsed = extractJsonObject(block.text);
  return validate(parsed);
}
