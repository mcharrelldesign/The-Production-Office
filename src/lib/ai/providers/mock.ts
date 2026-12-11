import type { ConceptContext } from "../context";
import type { ConceptOutput } from "../schemas";
import type { ConceptProvider } from "./types";

/**
 * Stand-in generator for local work and tests (brief §07: mock generation must work
 * without credentials and be visibly labelled). It doesn't write ideas. It arranges the
 * inputs into correctly shaped placeholder concepts, quoting them rather than inventing,
 * so the whole flow can be exercised. Deterministic for the same inputs.
 */

const ANGLES = [
  { series: "shit_should_be_easier", nature: "observation", output: "instagram_post", format: "carousel" },
  { series: "field_notes", nature: "observation", output: "linkedin_post", format: "text" },
  { series: "nobody_asked", nature: "fictional_concept", output: "instagram_post", format: "single_image" },
  { series: null, nature: "proposed_product", output: "feedback_request", format: null },
  { series: "so_i_built_a_thing", nature: "work_in_progress", output: "case_study", format: null },
  { series: null, nature: "observation", output: "essay", format: null },
] as const;

function excerpt(text: string, words = 12) {
  const parts = text.replace(/\s+/g, " ").trim().split(" ");
  return parts.length > words ? `${parts.slice(0, words).join(" ")}…` : parts.join(" ");
}

export const mockProvider: ConceptProvider = {
  name: "mock",
  model: "mock-concepts-1",
  async generateConcepts(context: ConceptContext) {
    const focus = context.ideas.find((i) => i.id === context.focusIdeaId);
    const pool = focus ? [focus] : context.ideas;
    const concepts: ConceptOutput[] = Array.from({ length: context.count }, (_, n) => {
      const angle = ANGLES[n % ANGLES.length];
      const idea = pool.length ? pool[n % pool.length] : undefined;
      const project = idea?.projectId ? context.projects.find((p) => p.id === idea.projectId) : undefined;
      const quoted = idea ? `“${excerpt(idea.text)}”` : "the Rider";
      const refs = [idea?.handle, project?.handle, context.rider[0]?.handle].filter((r): r is string => Boolean(r));
      return {
        title: `Mock concept ${n + 1}`,
        hook: `[Mock] Angle ${n + 1} (${angle.nature.replace(/_/g, " ")}) on ${quoted}`,
        premise: `Placeholder from the stand-in generator. A real provider would develop ${quoted} here.`,
        audience: "Placeholder audience.",
        whyItMatters: "Placeholder: the real generator explains the stakes.",
        visualDirection: "Placeholder visual direction.",
        series: angle.series,
        nature: angle.nature,
        outputs: [{ type: angle.output, format: angle.format, why: "Placeholder rationale." }],
        sourceRefs: refs,
        claimFlags:
          n === 0
            ? [{ claim: "Example flag from the stand-in generator", reason: "Shows how claims needing checks appear." }]
            : [],
      };
    });
    return { output: { concepts }, usage: { inputTokens: 0, outputTokens: 0 } };
  },
};
