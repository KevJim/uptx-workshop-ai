import { createServerClient as createSupabaseServerClient } from "@supabase/ssr";

export type CookieHandlers = {
  getAll: () => { name: string; value: string }[];
  setAll: (cookies: { name: string; value: string; options?: Record<string, unknown> }[]) => void;
};

export function createServerClient(url: string, anonKey: string, cookies: CookieHandlers) {
  if (!url || !anonKey) {
    throw new Error("Supabase URL and anon key are required");
  }

  return createSupabaseServerClient(url, anonKey, { cookies });
}
