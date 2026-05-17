import { createClient } from "@supabase/supabase-js";
import WebSocket from "ws";
const g = globalThis as { WebSocket?: unknown };
if (!g.WebSocket) g.WebSocket = WebSocket;

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const supabase = createClient(url, anon, { auth: { persistSession: false } });

  const { count } = await supabase
    .from("casualties")
    .select("*", { count: "exact", head: true });
  console.log(`Total rows: ${count}`);

  const samples = await supabase
    .from("casualties")
    .select(
      "full_name, branch, rank, home_city, home_state_code, date_of_casualty, panel, line, casualty_country",
    )
    .limit(3);
  console.log("\nSample rows (public-safe fields only):");
  console.log(JSON.stringify(samples.data, null, 2));

  const stateBreakdown = await supabase
    .from("casualties")
    .select("home_state_code", { count: "exact", head: false })
    .eq("home_state_code", "OH");
  console.log(`\nOhio (OH) home-of-record count: ${stateBreakdown.count}`);

  const branchBreakdown = await supabase
    .from("casualties")
    .select("branch", { count: "exact", head: false })
    .eq("branch", "MARINE CORPS");
  console.log(`Marine Corps count: ${branchBreakdown.count}`);

  const yearBreakdown = await supabase
    .from("casualties")
    .select("year_of_casualty", { count: "exact", head: false })
    .eq("year_of_casualty", 1968);
  console.log(`1968 deaths: ${yearBreakdown.count}`);

  const nullPanel = await supabase
    .from("casualties")
    .select("*", { count: "exact", head: true })
    .is("panel", null);
  console.log(`\nRows missing panel: ${nullPanel.count}`);

  const nullDOC = await supabase
    .from("casualties")
    .select("*", { count: "exact", head: true })
    .is("date_of_casualty", null);
  console.log(`Rows missing date_of_casualty: ${nullDOC.count}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
