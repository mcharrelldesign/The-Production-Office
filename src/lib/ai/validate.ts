import { NATURE, OUTPUT_TYPE } from "@/lib/domain/vocabulary";
import type { ConceptContext } from "./context";
import type { ConceptBatch, ConceptOutput } from "./schemas";

/**
 * Deterministic checks on parsed model output (architecture: "Guardrails the project
 * model makes enforceable"). Nothing here trusts the model:
 *
 * - Source handles must be ones we supplied; others are dropped and noted.
 * - work_in_progress / completed_work must cite a project whose stage supports it,
 *   otherwise the claim is flagged for a human.
 * - Social format is kept only for social outputs.
 * - Repeated hooks within a batch are dropped.
 */

export type ValidatedConcept = Omit<ConceptOutput, "sourceRefs"> & {
  primaryOutput: ConceptOutput["outputs"][number]["type"];
  socialFormat: ConceptOutput["outputs"][number]["format"];
  ideaIds: string[];
  projectIds: string[];
  /** Handles as cited, for display ("from I1"). */
  citedHandles: string[];
  qualityFlags: { flag: string; detail: string }[];
};

const SUPPORTING_STAGE = { work_in_progress: ["in_progress", "released"], completed_work: ["released"] } as const;

export function validateConcepts(batch: ConceptBatch, context: ConceptContext): ValidatedConcept[] {
  const byHandle = new Map(context.handles.map((h) => [h.handle.toUpperCase(), h]));
  const seenHooks = new Set<string>();
  const out: ValidatedConcept[] = [];

  for (const concept of batch.concepts) {
    const hookKey = concept.hook.toLowerCase().replace(/\W+/g, " ").trim();
    if (seenHooks.has(hookKey)) continue;
    seenHooks.add(hookKey);

    const qualityFlags: ValidatedConcept["qualityFlags"] = [];
    const claimFlags = [...concept.claimFlags];
    const ideaIds = new Set<string>();
    const projectIds = new Set<string>();
    const supportingStages = new Set<string>();
    const cited: string[] = [];

    for (const raw of concept.sourceRefs) {
      const handle = byHandle.get(raw.toUpperCase());
      if (!handle) {
        qualityFlags.push({
          flag: "unknown_source",
          detail: `Cited “${raw}”, which wasn't among the inputs. Ignored.`,
        });
        continue;
      }
      cited.push(handle.handle);
      if (handle.kind === "idea") ideaIds.add(handle.id);
      if (handle.kind === "project") {
        projectIds.add(handle.id);
        supportingStages.add(handle.stage);
      }
    }

    if (concept.nature === "work_in_progress" || concept.nature === "completed_work") {
      const allowed: readonly string[] = SUPPORTING_STAGE[concept.nature];
      if (![...supportingStages].some((stage) => allowed.includes(stage))) {
        claimFlags.unshift({
          claim: `Presented as ${NATURE[concept.nature].toLowerCase()}`,
          reason: "No cited project's stage supports that. Treat it as an idea until it's real.",
        });
      }
    }

    const outputs = concept.outputs.map((o) => ({
      ...o,
      format: OUTPUT_TYPE[o.type].family === "social" ? o.format : null,
    }));

    if (!cited.some((h) => !h.startsWith("R")) && context.ideas.length + context.projects.length > 0) {
      qualityFlags.push({ flag: "no_source", detail: "Doesn't cite any idea or project it was given." });
    }

    out.push({
      ...concept,
      outputs,
      claimFlags,
      primaryOutput: outputs[0].type,
      socialFormat: outputs[0].format,
      ideaIds: [...ideaIds],
      projectIds: [...projectIds],
      citedHandles: [...new Set(cited)],
      qualityFlags,
    });
  }
  return out;
}
