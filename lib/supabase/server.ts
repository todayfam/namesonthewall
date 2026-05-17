import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cachedAnon: SupabaseClient | null = null;
let cachedService: SupabaseClient | null = null;

export function getSupabaseServerClient(): SupabaseClient {
  if (cachedAnon) return cachedAnon;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY is not set. See .env.example.",
    );
  }
  cachedAnon = createClient(url, anonKey, {
    auth: { persistSession: false },
  });
  return cachedAnon;
}

// Service-role client — only call from server scripts (e.g. the DCAS importer).
// Never import this from a route handler that returns its results to the browser.
export function getSupabaseServiceClient(): SupabaseClient {
  if (cachedService) return cachedService;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set. See .env.example.",
    );
  }
  cachedService = createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
  return cachedService;
}
