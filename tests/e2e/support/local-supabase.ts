import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

type Status = Record<string, string | undefined>;

let status: Status | undefined;

/** Local stack details from the Supabase CLI. Keys stay in memory. */
export function localSupabase() {
  status ??= JSON.parse(
    execFileSync("npx", ["supabase", "status", "-o", "json"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }),
  ) as Status;
  const apiUrl = status.API_URL;
  const serviceKey = status.SECRET_KEY ?? status.SERVICE_ROLE_KEY;
  const mailUrl = status.INBUCKET_URL ?? status.MAILPIT_URL ?? "http://127.0.0.1:54324";
  if (!apiUrl || !serviceKey) throw new Error("Local Supabase isn't running. Run npm run setup:local.");
  return { apiUrl, serviceKey, mailUrl };
}

export function adminClient() {
  const { apiUrl, serviceKey } = localSupabase();
  return createClient(apiUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

type MailSummary = { ID: string; Created: string; To: { Address: string }[] };

/** Message IDs currently in the local inbox for an address. */
export async function inboxIds(address: string): Promise<Set<string>> {
  const { mailUrl } = localSupabase();
  const res = await fetch(`${mailUrl}/api/v1/search?query=${encodeURIComponent(`to:"${address}"`)}`);
  if (!res.ok) throw new Error(`Mail server search failed: ${res.status}`);
  const body = (await res.json()) as { messages: MailSummary[] };
  return new Set(body.messages.map((m) => m.ID));
}

/** Wait for a new email to `address` (not in `seen`) and return the 6-digit code in it. */
export async function waitForCode(address: string, seen: Set<string>, timeoutMs = 15_000): Promise<string> {
  const { mailUrl } = localSupabase();
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const fresh = [...(await inboxIds(address))].filter((id) => !seen.has(id));
    if (fresh.length > 0) {
      const res = await fetch(`${mailUrl}/api/v1/message/${fresh[0]}`);
      const message = (await res.json()) as { Text?: string; HTML?: string };
      const code = `${message.Text ?? ""} ${message.HTML ?? ""}`.match(/\b(\d{6})\b/)?.[1];
      if (code) return code;
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`No sign-in code arrived for ${address}`);
}
