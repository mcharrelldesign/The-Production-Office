import { describe, expect, it } from "vitest";
import { ConfigurationError, missingSignInSettings, parseEnv, publicSupabaseKey } from "@/lib/config/env-schema";

const valid = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  APP_OWNER_EMAIL: "owner@example.test",
  APP_TIMEZONE: "America/New_York",
};

describe("parseEnv", () => {
  it("accepts a complete configuration", () => {
    expect(parseEnv(valid).APP_OWNER_EMAIL).toBe("owner@example.test");
  });

  it("applies defaults for optional values left empty", () => {
    const env = parseEnv({ ...valid, NEXT_PUBLIC_SITE_URL: "", APP_TIMEZONE: undefined });
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
    expect(env.APP_TIMEZONE).toBe("America/New_York");
  });

  it("names every missing variable at once, and treats blank as missing", () => {
    try {
      parseEnv({ ...valid, APP_OWNER_EMAIL: "  ", NEXT_PUBLIC_SUPABASE_URL: undefined });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigurationError);
      const message = (error as Error).message;
      expect(message).toContain("APP_OWNER_EMAIL is not set");
      expect(message).toContain("NEXT_PUBLIC_SUPABASE_URL is not set");
    }
  });

  it("never echoes a secret value in its error", () => {
    try {
      parseEnv({ ...valid, NEXT_PUBLIC_SUPABASE_URL: "not a url sb_secret_ABC123" });
      expect.unreachable();
    } catch (error) {
      expect((error as Error).message).toContain("NEXT_PUBLIC_SUPABASE_URL");
      expect((error as Error).message).not.toContain("sb_secret_ABC123");
    }
  });

  it("rejects an unknown time zone", () => {
    expect(() => parseEnv({ ...valid, APP_TIMEZONE: "Mars/Olympus_Mons" })).toThrow(/APP_TIMEZONE/);
  });
});

describe("publicSupabaseKey", () => {
  it("prefers the publishable key and falls back to the integration's anon key", () => {
    expect(publicSupabaseKey("sb_publishable_x", "anon_y")).toBe("sb_publishable_x");
    expect(publicSupabaseKey(undefined, "anon_y")).toBe("anon_y");
    expect(publicSupabaseKey("  ", "anon_y")).toBe("anon_y");
    expect(publicSupabaseKey(undefined, undefined)).toBeUndefined();
  });
});

describe("missingSignInSettings", () => {
  it("names what's missing, and never echoes a value", () => {
    expect(
      missingSignInSettings({
        NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "secretish",
      }),
    ).toEqual(["APP_OWNER_EMAIL"]);
    const all = missingSignInSettings({}).join(" ");
    expect(all).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(all).not.toContain("secretish");
  });
});
