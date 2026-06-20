import { describe, expect, it } from "vitest";
import { createBrowserClient } from "./client";
import { createServerClient } from "./server";

describe("createBrowserClient", () => {
  it("throws when url is missing", () => {
    expect(() => createBrowserClient("", "anon-key")).toThrow(
      "Supabase URL and anon key are required"
    );
  });

  it("throws when anon key is missing", () => {
    expect(() =>
      createBrowserClient("https://example.supabase.co", "")
    ).toThrow("Supabase URL and anon key are required");
  });

  it("returns a Supabase client when config is valid", () => {
    const client = createBrowserClient(
      "https://example.supabase.co",
      "test-anon-key"
    );
    expect(client).toBeDefined();
    expect(typeof client.from).toBe("function");
  });
});

describe("createServerClient", () => {
  const cookieHandlers = {
    getAll: () => [] as { name: string; value: string }[],
    setAll: () => {},
  };

  it("throws when url is missing", () => {
    expect(() => createServerClient("", "anon-key", cookieHandlers)).toThrow(
      "Supabase URL and anon key are required"
    );
  });

  it("throws when anon key is missing", () => {
    expect(() =>
      createServerClient("https://example.supabase.co", "", cookieHandlers)
    ).toThrow("Supabase URL and anon key are required");
  });

  it("returns a Supabase client when config is valid", () => {
    const client = createServerClient(
      "https://example.supabase.co",
      "test-anon-key",
      cookieHandlers
    );
    expect(client).toBeDefined();
    expect(typeof client.from).toBe("function");
  });
});
