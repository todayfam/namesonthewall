import { createClient } from "@supabase/supabase-js";
// Node 20 lacks a native WebSocket; supabase-js's realtime client needs one.
import WebSocket from "ws";
const g = globalThis as { WebSocket?: unknown };
if (!g.WebSocket) g.WebSocket = WebSocket;

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) {
    console.error("Supabase env vars missing.");
    process.exit(1);
  }
  const supabase = createClient(url, anon, { auth: { persistSession: false } });

  const read = await supabase
    .from("casualties")
    .select("*", { count: "exact", head: true });
  console.log(
    "anon read:",
    read.error ? `FAIL — ${read.error.message}` : `ok (count=${read.count})`,
  );

  const write = await supabase
    .from("casualties")
    .insert({ id: "__rls_check__", last_name: "x", first_name: "y" });
  console.log(
    "anon write:",
    write.error
      ? `correctly denied — ${write.error.code ?? ""} ${write.error.message}`
      : "FAIL — write succeeded but should have been denied by RLS",
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
