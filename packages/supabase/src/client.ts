import { createBrowserClient as createSupabaseBrowserClient } from "@supabase/ssr";

export function createBrowserClient(url: string, anonKey: string) {
  if (!url || !anonKey) {
    throw new Error("Supabase URL and anon key are required");
  }

  return createSupabaseBrowserClient(url, anonKey);
}
