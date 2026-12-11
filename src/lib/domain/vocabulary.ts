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

/** Where a capture sits. The Advance shows the inbox; the Back Burner shows what's marinating. */
export const IDEA_STATE = {
  inbox: "Inbox",
  marinating: "Marinating",
  archived: "Archived",
} as const;
export type IdeaState = keyof typeof IDEA_STATE;

/** Projects are first-class: something made or being explored (Docs/architecture.md). */
export const PROJECT_KIND = {
  product: "Product",
  prototype: "Prototype",
  experiment: "Experiment",
  tool: "Tool",
  writing: "Writing",
  research: "Research",
  other: "Other",
} as const;
export type ProjectKind = keyof typeof PROJECT_KIND;

export const PROJECT_STAGE = {
  exploring: "Exploring",
  in_progress: "In progress",
  released: "Released",
  paused: "Paused",
  archived: "Archived",
} as const;
export type ProjectStage = keyof typeof PROJECT_STAGE;

/**
 * What may be said about a project. Set by the owner, never inferred. `private` keeps a
 * project out of AI context entirely; `abstract_only` lets it in without names.
 */
export const DISCLOSURE = {
  private: { label: "Private", hint: "Never sent to the AI." },
  abstract_only: {
    label: "Abstract only",
    hint: "The AI can use it, but keeps client, employer and product names out.",
  },
  public: { label: "Public", hint: "Can be named and described openly." },
} as const;
export type Disclosure = keyof typeof DISCLOSURE;

/** Sections of the Rider. Order here is the suggested order on the page. */
export const RIDER_KIND = {
  direction: "Editorial direction",
  brand: "Brand architecture",
  series: "Series",
  voice: "Voice",
  boundaries: "Boundaries",
  channels: "Channels",
  examples: "Examples",
  preferences: "Preferences",
  other: "Other",
} as const;
export type RiderKind = keyof typeof RIDER_KIND;

/** A Rider version is provisional until the owner approves it. Approval is a new version. */
export const RIDER_STATUS = {
  provisional: { label: "Provisional", tone: "attention" },
  approved: { label: "Approved", tone: "neutral" },
} as const satisfies Record<string, { label: string; tone: "live" | "attention" | "neutral" }>;
export type RiderStatus = keyof typeof RIDER_STATUS;
