import { z } from "zod";
import { RIDER_KIND, RIDER_STATUS } from "./vocabulary";

/** Rules for Rider entries. Limits match supabase/migrations/20261210000200_rider.sql. */

export const RIDER_TITLE_MAX = 120;
export const RIDER_BODY_MAX = 20_000;
export const RIDER_NOTE_MAX = 500;

const kinds = Object.keys(RIDER_KIND) as [keyof typeof RIDER_KIND, ...(keyof typeof RIDER_KIND)[]];
const statuses = Object.keys(RIDER_STATUS) as [keyof typeof RIDER_STATUS, ...(keyof typeof RIDER_STATUS)[]];

export const riderEntrySchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give the entry a title.")
    .max(RIDER_TITLE_MAX, `Keep the title under ${RIDER_TITLE_MAX} characters.`),
  kind: z.enum(kinds, { error: "Pick a section." }),
  body: z
    .string()
    .trim()
    .min(1, "Write the guidance itself.")
    .max(RIDER_BODY_MAX, `Keep it under ${RIDER_BODY_MAX.toLocaleString("en-US")} characters.`),
  status: z.enum(statuses, { error: "Pick provisional or approved." }),
  note: z
    .string()
    .trim()
    .max(RIDER_NOTE_MAX, `Keep the note under ${RIDER_NOTE_MAX} characters.`)
    .transform((note) => note || null),
});
export type RiderEntryInput = z.infer<typeof riderEntrySchema>;

/** Field errors keyed by field name, first message each. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
