import { createClient } from "@supabase/supabase-js";

// Both values are public browser configuration. Keep them explicit here: the
// platform injects its own VITE_SUPABASE_URL for Lovable Cloud in preview.
const supabaseUrl = "https://cuovjhpqrlckeizypbwr.supabase.co";
const supabaseAnonKey = "sb_publishable_K20U3IKh2ICdrG8w3kziDw_3biSRaQR";

// Publishable keys are opaque strings, not JWTs. Keep them in the apikey header
// and leave Authorization available for the signed-in user's access token.
function externalSupabaseFetch(input: RequestInfo | URL, init?: RequestInit) {
  const headers = new Headers(
    typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
  );

  if (init?.headers) {
    new Headers(init.headers).forEach((value, key) => headers.set(key, value));
  }

  if (headers.get("Authorization") === `Bearer ${supabaseAnonKey}`) {
    headers.delete("Authorization");
  }
  headers.set("apikey", supabaseAnonKey);

  return fetch(input, { ...init, headers });
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  global: { fetch: externalSupabaseFetch },
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});
