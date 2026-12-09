import type { ConceptCardData } from "@/components/concepts/concept-card";

/**
 * Specimen content for layout review only. Written by hand from the owner's two supplied
 * test inputs. NOT generated output, and not a quality bar for generation.
 */
export const SPECIMEN_CONCEPTS: ConceptCardData[] = [
  {
    series: "shit_should_be_easier",
    nature: "observation",
    outputs: ["instagram_post", "linkedin_post", "feedback_request"],
    format: "carousel",
    state: "proposed",
    title: "The morning retype",
    hook: "The information already exists. Someone retypes it into a group text anyway, every show day.",
    premise:
      "A breakdown of the daily translation from advance sheet to local production group text: what gets copied, what gets lost, and why it ends up in a group text at all. The problem is the format gap, not the people doing the retyping.",
    whyItMatters:
      "Real, recurring friction that anyone who has advanced a show will recognise. It doesn't need a punchline to land.",
    visualDirection:
      "Slide one: the advance. Slide two: the group text. Between them, the retyping laid out line by line in mono.",
    claimFlags: [
      {
        claim: "Frames this as an everyday touring practice",
        reason: "Based on one owner observation. Keep it first person; don't generalise to every tour.",
      },
    ],
    sourceRefs: ["IDEA·7f3a"],
  },
  {
    series: "nobody_asked",
    nature: "fictional_concept",
    outputs: ["instagram_post", "product"],
    format: "carousel",
    state: "shortlisted",
    title: "AS ADVANCED",
    hook: "Top notes of confirmed parking. A heart of fully stocked green room. A base of the dressing room described as spacious.",
    premise:
      "A luxury candle campaign, shot with the seriousness of a fragrance launch, for the backstage that only ever existed in the advance. Every scent is a line item that was promised in writing and never materialised.",
    whyItMatters:
      "The gap between the document and the building is universal backstage. The joke is the gap; the craft is treating it like a real product.",
    visualDirection:
      "Black glass vessel, label set like a spec sheet, one hard light on seamless. Fragrance-ad restraint, no winking.",
    claimFlags: [
      {
        claim: "Quotes advance language",
        reason: "Keep quoted lines generic. Nothing lifted from a real advance, venue or crew.",
      },
    ],
    sourceRefs: ["IDEA·c41d"],
  },
];
