/**
 * Editorial vocabulary shared by the UI, the AI output schemas and the database enums.
 * Keys are stable identifiers; labels are presentation and can change freely.
 */

/** Recurring editorial series. Optional on a concept: a case study or product needn't belong to one. */
export const SERIES = {
  shit_should_be_easier: { label: "SHIT THAT SHOULD BE EASIER.", job: "Authentic problems worth solving." },
  so_i_built_a_thing: {
    label: "SO I BUILT A THING.",
    job: "Real prototypes, experiments and products in development.",
  },
  nobody_asked: { label: "NOBODY ASKED FOR THIS.", job: "Satirical creative direction, executed unnecessarily well." },
  field_notes: { label: "FIELD NOTES.", job: "Observations about design, technology, touring and people." },
} as const;
export type SeriesKey = keyof typeof SERIES;

/** What a concept claims to be. The AI must never blur these (owner brief §07). */
export const NATURE = {
  observation: "Observation",
  fictional_concept: "Fictional concept",
  proposed_product: "Proposed product",
  work_in_progress: "Work in progress",
  completed_work: "Completed work",
} as const;
export type NatureKey = keyof typeof NATURE;

/**
 * What a concept could become. Social posts are one family among several: a single project
 * can yield a post, an essay, a case study and a product (owner direction, 2026-12-08).
 * Milestone One only proposes these; deliverables (M2+) make them real.
 */
export const OUTPUT_TYPE = {
  instagram_post: { label: "Instagram", family: "social" },
  linkedin_post: { label: "LinkedIn", family: "social" },
  article: { label: "Article", family: "writing" },
  essay: { label: "Essay", family: "writing" },
  case_study: { label: "Case study", family: "portfolio" },
  interactive_demo: { label: "Interactive demo", family: "experience" },
  public_beta: { label: "Public beta", family: "experience" },
  resource: { label: "Downloadable resource", family: "product" },
  product: { label: "Plugin, template or product", family: "product" },
  feedback_request: { label: "Feedback request", family: "validation" },
} as const;
export type OutputTypeKey = keyof typeof OUTPUT_TYPE;

/** Format applies to social outputs only. */
export const SOCIAL_FORMAT = {
  carousel: "Carousel",
  single_image: "Single image",
  reel_script: "Reel script",
  text: "Text post",
} as const;
export type SocialFormatKey = keyof typeof SOCIAL_FORMAT;

/** Concept decision states and how each one reads in the interface. */
export const CONCEPT_STATE = {
  proposed: { label: "Awaiting decision", tone: "attention" },
  shortlisted: { label: "Shortlisted", tone: "neutral" },
  marinating: { label: "Marinating", tone: "neutral" },
  rejected: { label: "Rejected", tone: "neutral" },
} as const satisfies Record<string, { label: string; tone: "live" | "attention" | "neutral" }>;
export type ConceptState = keyof typeof CONCEPT_STATE;
