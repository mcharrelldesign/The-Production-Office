import { z } from "zod";
import { NATURE, OUTPUT_TYPE, SERIES, SOCIAL_FORMAT } from "@/lib/domain/vocabulary";

/**
 * The generate_concepts output contract (brief §07, architecture "Output vocabulary").
 * Every provider's output is parsed with this before anything is saved. Limits match
 * the database checks in 20261210000300_whiteboard.sql.
 */

const keys = <T extends Record<string, unknown>>(record: T) =>
  Object.keys(record) as [keyof T & string, ...(keyof T & string)[]];

export const CONCEPT_PROMPT_VERSION = "concepts-v1";
export const CONCEPT_COUNT = { min: 1, max: 6, default: 4 } as const;

export const proposedOutputSchema = z.object({
  type: z.enum(keys(OUTPUT_TYPE)),
  format: z.enum(keys(SOCIAL_FORMAT)).nullable(),
  why: z.string().trim().min(1).max(300),
});

export const claimFlagSchema = z.object({
  claim: z.string().trim().min(1).max(300),
  reason: z.string().trim().min(1).max(300),
});

export const conceptOutputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  hook: z.string().trim().min(1).max(600),
  premise: z.string().trim().max(2000),
  audience: z.string().trim().max(600),
  whyItMatters: z.string().trim().max(1200),
  visualDirection: z.string().trim().max(1200),
  series: z.enum(keys(SERIES)).nullable(),
  nature: z.enum(keys(NATURE)),
  outputs: z.array(proposedOutputSchema).min(1).max(3),
  /** Handles of the inputs it draws on, e.g. "I1", "P2". Checked against what was supplied. */
  sourceRefs: z.array(z.string().trim().max(20)).max(10),
  claimFlags: z.array(claimFlagSchema).max(10),
});
export type ConceptOutput = z.infer<typeof conceptOutputSchema>;

export const conceptBatchSchema = z.object({
  concepts: z.array(conceptOutputSchema).min(1).max(CONCEPT_COUNT.max),
});
export type ConceptBatch = z.infer<typeof conceptBatchSchema>;

/**
 * The same shape without length or count limits, for the provider's strict JSON schema.
 * Structured outputs guarantee the shape; our own limits are enforced afterwards by
 * conceptBatchSchema, so an over-long field fails validation instead of the request.
 */
export const conceptBatchWireSchema = z.object({
  concepts: z.array(
    z.object({
      title: z.string(),
      hook: z.string(),
      premise: z.string(),
      audience: z.string(),
      whyItMatters: z.string(),
      visualDirection: z.string(),
      series: z.enum(keys(SERIES)).nullable(),
      nature: z.enum(keys(NATURE)),
      outputs: z.array(
        z.object({ type: z.enum(keys(OUTPUT_TYPE)), format: z.enum(keys(SOCIAL_FORMAT)).nullable(), why: z.string() }),
      ),
      sourceRefs: z.array(z.string()),
      claimFlags: z.array(z.object({ claim: z.string(), reason: z.string() })),
    }),
  ),
});
