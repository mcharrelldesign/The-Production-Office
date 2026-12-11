import { z } from "zod";

const empty = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.preprocess(empty, z.url()),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.preprocess(empty, z.string().min(1)),
  NEXT_PUBLIC_SITE_URL: z.preprocess(empty, z.url().default("http://localhost:3000")),
  APP_OWNER_EMAIL: z.preprocess(empty, z.email()),
  /** Which creative provider generation uses. Mock needs no credentials and is always labelled. */
  AI_PROVIDER: z.preprocess(empty, z.enum(["mock", "openai"]).default("mock")),
  APP_TIMEZONE: z.preprocess(
    empty,
    z
      .string()
      .default("America/New_York")
      .refine((tz) => {
        try {
          new Intl.DateTimeFormat("en-US", { timeZone: tz });
          return true;
        } catch {
          return false;
        }
      }, "must be an IANA time zone, e.g. America/New_York"),
  ),
});

export type AppEnv = z.infer<typeof schema>;

export class ConfigurationError extends Error {
  constructor(public readonly problems: string[]) {
    super(
      `The Production Office is missing configuration:\n${problems.map((p) => `  · ${p}`).join("\n")}\n` +
        `Copy .env.example to .env.local and fill these in (see README → Setup).`,
    );
    this.name = "ConfigurationError";
  }
}

/**
 * The Supabase public key. Vercel's Supabase integration names it ..._ANON_KEY; newer
 * dashboards call it the publishable key. Both are the public, RLS-bound key, never the
 * secret one. Read literally, so Next can inline them in browser bundles.
 */
export function publicSupabaseKey(publishable: string | undefined, anon: string | undefined): string | undefined {
  return publishable?.trim() || anon?.trim() || undefined;
}

/** Names (never values) of the settings sign-in can't work without. */
export function missingSignInSettings(raw: Record<string, string | undefined>): string[] {
  const missing: string[] = [];
  if (!raw.NEXT_PUBLIC_SUPABASE_URL?.trim()) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!publicSupabaseKey(raw.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, raw.NEXT_PUBLIC_SUPABASE_ANON_KEY)) {
    missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY (or …_PUBLISHABLE_KEY)");
  }
  if (!raw.APP_OWNER_EMAIL?.trim()) missing.push("APP_OWNER_EMAIL");
  return missing;
}

/** Validate raw environment values. Error messages name variables, never values. */
export function parseEnv(raw: Record<string, string | undefined>): AppEnv {
  const result = schema.safeParse(raw);
  if (result.success) return result.data;
  const problems = result.error.issues.map((issue) => {
    const name = String(issue.path[0]);
    return raw[name] === undefined || raw[name]?.trim() === "" ? `${name} is not set` : `${name} ${issue.message}`;
  });
  throw new ConfigurationError(problems);
}
