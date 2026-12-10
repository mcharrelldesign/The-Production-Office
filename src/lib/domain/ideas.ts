import { z } from "zod";
import { DISCLOSURE, PROJECT_STAGE } from "./vocabulary";

/**
 * Rules for captures in the Advance. Pure: shared by server actions and unit tests.
 * Limits match the database checks in supabase/migrations/20261210000100_advance.sql.
 */

export const IDEA_TEXT_MAX = 10_000;
export const URL_MAX = 2048;
export const TAG_MAX = 40;
export const TAGS_PER_IDEA_MAX = 12;
export const PROJECT_TITLE_MAX = 160;

/** Accepts "example.com/x" as well as full links; stores http(s) only. Empty → null. */
export function normalizeUrl(raw: string): string | null | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return undefined;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
  if (!url.hostname.includes(".") && url.hostname !== "localhost") return undefined;
  const href = url.href;
  return href.length <= URL_MAX ? href : undefined;
}

/** "Touring, design , touring" → ["touring", "design"]. A leading # is dropped. */
export function normalizeTags(raw: string): string[] {
  const seen = new Set<string>();
  for (const part of raw.split(",")) {
    const name = part.trim().replace(/^#+/, "").replace(/\s+/g, " ").toLowerCase();
    if (name && name.length <= TAG_MAX) seen.add(name);
  }
  return [...seen].slice(0, TAGS_PER_IDEA_MAX);
}

/** Short, readable label for a stored link: the host without "www.". */
export function linkLabel(href: string): string {
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return href;
  }
}

export type CaptureInput = { text: string; url: string | null };
export type CaptureErrors = Partial<Record<"text" | "url", string>>;

export function parseCapture(form: {
  text: unknown;
  url: unknown;
}): { ok: true; value: CaptureInput } | { ok: false; errors: CaptureErrors } {
  const text = typeof form.text === "string" ? form.text.trim() : "";
  const url = normalizeUrl(typeof form.url === "string" ? form.url : "");
  const errors: CaptureErrors = {};
  if (!text) errors.text = "Write something first. A half-formed thought is fine.";
  else if (text.length > IDEA_TEXT_MAX)
    errors.text = `Keep it under ${IDEA_TEXT_MAX.toLocaleString("en-US")} characters.`;
  if (url === undefined) errors.url = "That link doesn't look right. Paste the full web address.";
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { text, url: url ?? null } };
}

export const newProjectSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give the project a name.")
    .max(PROJECT_TITLE_MAX, `Keep the name under ${PROJECT_TITLE_MAX} characters.`),
  stage: z.enum(Object.keys(PROJECT_STAGE) as [keyof typeof PROJECT_STAGE, ...(keyof typeof PROJECT_STAGE)[]]),
  disclosure: z.enum(Object.keys(DISCLOSURE) as [keyof typeof DISCLOSURE, ...(keyof typeof DISCLOSURE)[]]),
});
export type NewProject = z.infer<typeof newProjectSchema>;

/**
 * Plain-language reason a database write failed, from its error code only (never the
 * content). The missing-table case is the usual one after a deploy that ran ahead of
 * its migration.
 */
export function describeSaveError(error: { code?: string; message?: string } | null): string {
  const code = error?.code ?? "";
  if (code === "42P01" || code === "PGRST205" || /could not find the table/i.test(error?.message ?? "")) {
    // The database's own wording names the missing table; it never contains user content.
    const detail = (error?.message ?? "").slice(0, 160);
    return `The database is missing the Advance tables. Run supabase/hosted-setup.sql in the Supabase SQL Editor. (${code}: ${detail})`;
  }
  if (code === "42501") return "The database refused this for your account. Ask the owner to check The Crew.";
  if (code === "23514") return "The database rejected that entry. Check the text and link.";
  return `Couldn't save that (${code || "no response"}). Try again.`;
}
