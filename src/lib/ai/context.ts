import type { Disclosure, ProjectKind, ProjectStage, RiderKind } from "@/lib/domain/vocabulary";

/**
 * Builds the context for generate_concepts from what the database returned. Pure, so the
 * confidentiality rules are unit-tested:
 *
 * - `private` projects never enter context, not even by name.
 * - `abstract_only` projects enter without their title or summary, with an instruction
 *   to keep client, employer and product names out. Only owner-written facts go in.
 * - Each input gets a short handle (R1, I1, P1). The model cites handles; the validator
 *   maps them back to ids and drops any it wasn't given.
 * - Text is capped, so a long capture can't crowd out the Rider.
 */

export type RiderInput = {
  versionId: string;
  entryId: string;
  title: string;
  kind: RiderKind;
  body: string;
  status: "provisional" | "approved";
};
export type IdeaInput = { id: string; text: string; url: string | null; projectId: string | null };
export type ProjectInput = {
  id: string;
  title: string;
  kind: ProjectKind;
  stage: ProjectStage;
  disclosure: Disclosure;
  summary: string | null;
  verifiedFacts: string[];
};

export const LIMITS = { ideaChars: 2000, riderChars: 24_000, ideas: 12, instructionChars: 500 } as const;

export type ContextHandle =
  | { handle: string; kind: "rider"; versionId: string }
  | { handle: string; kind: "idea"; id: string }
  | { handle: string; kind: "project"; id: string; stage: ProjectStage };

export type ConceptContext = {
  rider: (RiderInput & { handle: string })[];
  ideas: (IdeaInput & { handle: string; truncated: boolean })[];
  projects: (ProjectInput & { handle: string })[];
  instruction: string | null;
  count: number;
  focusIdeaId: string | null;
  handles: ContextHandle[];
  /** Exactly what was sent, recorded on the run (ids only, never content). */
  manifest: {
    riderVersionIds: string[];
    ideaIds: string[];
    projectIds: string[];
    withheldProjectIds: string[];
    focusIdeaId: string | null;
    count: number;
    hasInstruction: boolean;
  };
};

function clip(text: string, max: number) {
  return text.length > max ? { text: `${text.slice(0, max)}…`, truncated: true } : { text, truncated: false };
}

export function buildConceptContext(input: {
  rider: RiderInput[];
  ideas: IdeaInput[];
  projects: ProjectInput[];
  instruction?: string | null;
  count: number;
  focusIdeaId?: string | null;
}): ConceptContext {
  // Rider: in order, until the character budget runs out.
  let budget: number = LIMITS.riderChars;
  const rider: ConceptContext["rider"] = [];
  for (const entry of input.rider) {
    if (budget <= 0) break;
    const body = clip(entry.body, budget).text;
    budget -= body.length;
    rider.push({ ...entry, body, handle: `R${rider.length + 1}` });
  }

  const projectsById = new Map(input.projects.map((p) => [p.id, p]));
  const usable = (id: string | null) => {
    const project = id ? projectsById.get(id) : undefined;
    return project && project.disclosure !== "private" ? project : undefined;
  };

  const ideas: ConceptContext["ideas"] = input.ideas.slice(0, LIMITS.ideas).map((idea, i) => {
    const clipped = clip(idea.text, LIMITS.ideaChars);
    return {
      ...idea,
      text: clipped.text,
      truncated: clipped.truncated,
      // A link to a private project isn't mentioned at all.
      projectId: usable(idea.projectId)?.id ?? null,
      handle: `I${i + 1}`,
    };
  });

  const linked = [...new Set(ideas.map((i) => i.projectId).filter((id): id is string => Boolean(id)))];
  const projects: ConceptContext["projects"] = linked.map((id, i) => {
    const project = projectsById.get(id)!;
    const abstract = project.disclosure === "abstract_only";
    return {
      ...project,
      title: abstract ? "(name withheld)" : project.title,
      summary: abstract ? null : project.summary,
      handle: `P${i + 1}`,
    };
  });
  const withheld = [
    ...new Set(
      input.ideas
        .map((i) => i.projectId)
        .filter((id): id is string => Boolean(id) && projectsById.get(id!)?.disclosure === "private"),
    ),
  ];

  const instruction = input.instruction?.trim() ? input.instruction.trim().slice(0, LIMITS.instructionChars) : null;

  return {
    rider,
    ideas,
    projects,
    instruction,
    count: input.count,
    focusIdeaId: input.focusIdeaId ?? null,
    handles: [
      ...rider.map((r) => ({ handle: r.handle, kind: "rider" as const, versionId: r.versionId })),
      ...ideas.map((i) => ({ handle: i.handle, kind: "idea" as const, id: i.id })),
      ...projects.map((p) => ({ handle: p.handle, kind: "project" as const, id: p.id, stage: p.stage })),
    ],
    manifest: {
      riderVersionIds: rider.map((r) => r.versionId),
      ideaIds: ideas.map((i) => i.id),
      projectIds: projects.map((p) => p.id),
      withheldProjectIds: withheld,
      focusIdeaId: input.focusIdeaId ?? null,
      count: input.count,
      hasInstruction: Boolean(instruction),
    },
  };
}
