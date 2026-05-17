import type { CasualtyRecord } from "./types";

// DCAS stores names as "LAST FIRST MIDDLE" in `full_name` and split into
// the discrete fields. For display we usually want natural reading order:
// "FIRST MIDDLE LAST". This helper keeps the original ALL-CAPS styling
// (which matches the convention of names engraved on the memorial wall).
export function displayName(r: CasualtyRecord): string {
  const parts = [r.firstName, r.middleName, r.lastName].filter(
    (p): p is string => Boolean(p && p.trim().length > 0),
  );
  return parts.join(" ");
}
