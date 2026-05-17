import { getRedis } from "@/lib/upstash/redis";

// Daily spend cap, enforced in the app (Anthropic itself does not offer
// per-day caps — set a monthly cap at console.anthropic.com too as a
// backstop). Spend is tracked in Upstash with a key per calendar day
// (Eastern time) and accumulated as cents.
//
// Default: $5/day. Memorial-Day weekend, July 3–5, and Labor-Day weekend
// each raise the cap to $50/day to absorb expected memorial-site traffic
// spikes on those dates (Memorial Day, Independence Day, Labor Day).

const TIMEZONE = "America/New_York";
const DEFAULT_DAILY_CAP_CENTS = 500; // $5
const HOLIDAY_DAILY_CAP_CENTS = 5_000; // $50

const KEY_PREFIX = "spend:";
const KEY_TTL_SECONDS = 60 * 60 * 48; // expire 48h after last write

function getDatePartsInTimezone(date: Date): {
  year: number;
  month: number;
  day: number;
  ymd: string;
} {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  // en-CA gives YYYY-MM-DD format directly.
  const ymd = fmt.format(date);
  const [year, month, day] = ymd.split("-").map((n) => parseInt(n, 10));
  return { year, month, day, ymd };
}

// Day-of-month of the last Monday in a given month. (Used for Memorial
// and Labor Day calculations.)
function lastMondayOfMonth(year: number, month: number): number {
  const lastDayNum = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const lastDate = new Date(Date.UTC(year, month - 1, lastDayNum));
  const dow = lastDate.getUTCDay(); // 0=Sun..6=Sat
  const back = dow === 0 ? 6 : dow - 1;
  return lastDayNum - back;
}

function firstMondayOfMonth(year: number, month: number): number {
  const firstDate = new Date(Date.UTC(year, month - 1, 1));
  const dow = firstDate.getUTCDay();
  const forward = dow === 1 ? 0 : (8 - dow) % 7;
  return 1 + forward;
}

export function getTodaysCapCents(date: Date = new Date()): number {
  const { year, month, day } = getDatePartsInTimezone(date);

  // Memorial Day weekend: Sat–Sun–Mon ending on the last Monday of May.
  if (month === 5) {
    const memorialDay = lastMondayOfMonth(year, 5);
    if (day >= memorialDay - 2 && day <= memorialDay) {
      return HOLIDAY_DAILY_CAP_CENTS;
    }
  }

  // Independence Day window: July 3, 4, 5.
  if (month === 7 && day >= 3 && day <= 5) {
    return HOLIDAY_DAILY_CAP_CENTS;
  }

  // Labor Day weekend: Sat–Sun–Mon ending on the first Monday of September.
  if (month === 9) {
    const laborDay = firstMondayOfMonth(year, 9);
    if (day >= laborDay - 2 && day <= laborDay) {
      return HOLIDAY_DAILY_CAP_CENTS;
    }
  }

  return DEFAULT_DAILY_CAP_CENTS;
}

function todayKey(): string {
  const { ymd } = getDatePartsInTimezone(new Date());
  return KEY_PREFIX + ymd;
}

export async function recordSpend(costCents: number): Promise<void> {
  if (!Number.isFinite(costCents) || costCents <= 0) return;
  try {
    const redis = getRedis();
    const key = todayKey();
    // Cents are fractional (e.g. 0.0001 * tokens) so we multiply by 10_000
    // before storing — Upstash INCRBY takes integers. We'll convert back
    // when reading.
    const microCents = Math.round(costCents * 10_000);
    await redis.incrby(key, microCents);
    await redis.expire(key, KEY_TTL_SECONDS);
  } catch (err) {
    // Cache failures must never break search; log and move on.
    console.error("recordSpend failed:", err);
  }
}

export async function getTodaysSpendCents(): Promise<number> {
  try {
    const redis = getRedis();
    const key = todayKey();
    const v = await redis.get<number | string | null>(key);
    if (v == null) return 0;
    const microCents = typeof v === "number" ? v : parseInt(v, 10) || 0;
    return microCents / 10_000;
  } catch (err) {
    console.error("getTodaysSpend failed:", err);
    return 0;
  }
}

export type SpendStatus = {
  over: boolean;
  spentCents: number;
  capCents: number;
};

export async function checkSpendCap(): Promise<SpendStatus> {
  const capCents = getTodaysCapCents();
  const spentCents = await getTodaysSpendCents();
  return { over: spentCents >= capCents, spentCents, capCents };
}
