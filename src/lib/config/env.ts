import "server-only";
import { parseEnv, publicSupabaseKey, type AppEnv } from "./env-schema";

let cached: AppEnv | undefined;

/**
 * Validated server environment. Throws a readable error naming missing or invalid
 * variables (never their values) the first time anything needs configuration.
 */
export function env(): AppEnv {
  cached ??= parseEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publicSupabaseKey(
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    ),
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    APP_OWNER_EMAIL: process.env.APP_OWNER_EMAIL,
    APP_TIMEZONE: process.env.APP_TIMEZONE,
    AI_PROVIDER: process.env.AI_PROVIDER,
  });
  return cached;
}
