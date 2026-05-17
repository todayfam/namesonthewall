import * as XLSX from "xlsx";
import { createHash } from "node:crypto";
import WebSocket from "ws";
import { getSupabaseServiceClient } from "@/lib/supabase/server";

// Node 20 lacks a native WebSocket; supabase-js's realtime client needs one.
const g = globalThis as { WebSocket?: unknown };
if (!g.WebSocket) g.WebSocket = WebSocket;

type Row = Record<string, unknown>;

function s(v: unknown): string | null {
  if (v == null) return null;
  const t = String(v).trim();
  return t === "" ? null : t;
}

function parseDate(v: unknown): string | null {
  if (v == null) return null;
  const n = typeof v === "number" ? v : Number(String(v).trim());
  if (!Number.isFinite(n) || n <= 0) return null;
  const str = String(Math.trunc(n)).padStart(8, "0");
  if (str.length !== 8) return null;
  const year = str.slice(0, 4);
  const month = str.slice(4, 6);
  const day = str.slice(6, 8);
  if (month === "00" || day === "00") return null;
  return `${year}-${month}-${day}`;
}

function parseName(raw: string): {
  last: string;
  first: string;
  middle: string | null;
} {
  const parts = raw.trim().split(/\s+/);
  return {
    last: parts[0] ?? "",
    first: parts[1] ?? "",
    middle: parts.length > 2 ? parts.slice(2).join(" ") : null,
  };
}

function parsePanelLine(raw: string | null): {
  panel: string | null;
  line: string | null;
  combined: string | null;
} {
  if (!raw) return { panel: null, line: null, combined: null };
  const trimmed = raw.trim();
  const match = trimmed.match(/^(\S+)\s+(\S+)/);
  if (!match) return { panel: null, line: null, combined: trimmed };
  return { panel: match[1], line: match[2], combined: trimmed };
}

function boolFromYN(v: unknown): boolean | null {
  const t = s(v)?.toUpperCase();
  if (t === "Y") return true;
  if (t === "N") return false;
  return null;
}

function boolFromHostile(v: unknown): boolean | null {
  const t = s(v)?.toUpperCase();
  if (t === "H") return true;
  if (t === "N") return false;
  return null;
}

function makeId(fullName: string, dob: string | null, doc: string | null) {
  return createHash("sha1")
    .update(`${fullName}|${dob ?? ""}|${doc ?? ""}`)
    .digest("hex")
    .slice(0, 16);
}

type DbRow = {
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

function rowToDb(r: Row): DbRow {
  const fullName = (s(r["MEMBER NAME"]) ?? "").trim();
  const { last, first, middle } = parseName(fullName);
  const dob = parseDate(r["MEMBER BIRTHDATE"]);
  const doc = parseDate(r["INCIDENT OR DEATH DATE"]);
  const yoc = r["YEAR OF DEATH"] != null ? Number(r["YEAR OF DEATH"]) : null;
  const { panel, line, combined } = parsePanelLine(
    s(r["VIETNAM WALL ROW AND PANEL INDICATOR"]),
  );
  return {
    id: makeId(fullName, dob, doc),
    last_name: last || "UNKNOWN",
    first_name: first || "UNKNOWN",
    middle_name: middle,
    full_name: fullName,
    branch: s(r["MEMBER SERVICE NAME"]),
    rank: s(r["MEMBER RANK OR RATE"]),
    paygrade: s(r["MEMBER PAYGRADE"]),
    occupation_code: s(r["MEMBER OCCUPATION CODE"]),
    occupation: s(r["MEMBER OCCUPATION NAME"]),
    unit: s(r["MEMBER UNIT"]),
    gender: s(r["MEMBER'S GENDER"]),
    home_city: s(r["HOME OF RECORD CITY"]),
    home_county: s(r["HOME OF RECORD COUNTY"]),
    home_state_code: s(r["HOME OF RECORD STATE CODE"]),
    home_state_name: s(r["STATE OR PROVINCE NAME"]),
    home_country: s(r["HOME OF RECORD COUNTRY CODE"]),
    date_of_birth: dob,
    date_of_casualty: doc,
    year_of_casualty:
      yoc != null && Number.isFinite(yoc) ? Math.trunc(yoc) : null,
    casualty_country: s(r["COUNTRY/OVER WATER NAME"]),
    casualty_city: s(r["CASUALTY CITY"]),
    casualty_category: s(r["CASUALTY CATEGORY"]),
    hostile: boolFromHostile(r["HOSTILE OR NON-HOSTILE DEATH INDICATOR"]),
    remains_recovered: boolFromYN(r["REMAINS RECOVERED"]),
    panel,
    line,
    panel_line: combined,
    race: s(r["RACE NAME"]),
    ethnic_group: s(r["ETHNIC GROUP NAME"]),
    religion: s(r["RELIGION SHORT NAME"]),
    marital_status: s(r["MARITAL NAME"]),
    casualty_reason: s(r["CASUALTY REASON NAME"]),
    casualty_circumstances: s(r["CASUALTY CIRCUMSTANCES"]),
  };
}

async function main() {
  const path = process.argv[2] ?? `${process.env.HOME}/Downloads/DCAS.VN.EXT.xls`;
  console.log(`Reading ${path}...`);
  const wb = XLSX.readFile(path);
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Row>(sheet, { defval: null });
  console.log(`Loaded ${rows.length} rows from ${wb.SheetNames[0]}.`);

  const records = rows.map(rowToDb);

  const seen = new Map<string, number>();
  for (const r of records) seen.set(r.id, (seen.get(r.id) ?? 0) + 1);
  const dupes = [...seen.entries()].filter(([, n]) => n > 1);
  if (dupes.length) {
    console.warn(
      `WARNING: ${dupes.length} duplicate generated ids. First: ${dupes[0][0]} (${dupes[0][1]}x). These will collapse on upsert.`,
    );
  }

  const supabase = getSupabaseServiceClient();

  const BATCH = 500;
  let done = 0;
  for (let i = 0; i < records.length; i += BATCH) {
    const slice = records.slice(i, i + BATCH);
    const { error } = await supabase
      .from("casualties")
      .upsert(slice, { onConflict: "id" });
    if (error) {
      console.error(
        `\nBatch ${i}-${i + slice.length} failed: ${error.message}`,
      );
      process.exit(1);
    }
    done += slice.length;
    process.stdout.write(`\rUpserted ${done}/${records.length}`);
  }
  console.log("\nDone.");

  const { count, error: countErr } = await supabase
    .from("casualties")
    .select("*", { count: "exact", head: true });
  if (countErr) {
    console.error(`Final count failed: ${countErr.message}`);
    process.exit(1);
  }
  console.log(`Rows now in casualties table: ${count}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
