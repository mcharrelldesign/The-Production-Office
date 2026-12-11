import { describe, expect, it } from "vitest";
import { buildConceptContext, LIMITS, type ProjectInput } from "@/lib/ai/context";
import { renderConceptRequest, SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { mockProvider } from "@/lib/ai/providers/mock";
import { conceptBatchSchema, type ConceptOutput } from "@/lib/ai/schemas";
import { validateConcepts } from "@/lib/ai/validate";
import { canMoveConcept } from "@/lib/domain/concepts";

const rider = [
  {
    versionId: "rv1",
    entryId: "re1",
    title: "Voice",
    kind: "voice" as const,
    body: "Dry.",
    status: "approved" as const,
  },
];
const project = (over: Partial<ProjectInput>): ProjectInput => ({
  id: "p",
  title: "Acme Tour Tool",
  kind: "tool",
  stage: "exploring",
  disclosure: "public",
  summary: "Built for Acme Corp",
  verifiedFacts: [],
  ...over,
});

const context = (over: Partial<Parameters<typeof buildConceptContext>[0]> = {}) =>
  buildConceptContext({
    rider,
    ideas: [
      { id: "i-public", text: "Group texts every morning", url: null, projectId: "p-public" },
      { id: "i-abstract", text: "An internal tool", url: null, projectId: "p-abstract" },
      { id: "i-private", text: "Client thing", url: null, projectId: "p-private" },
    ],
    projects: [
      project({ id: "p-public", title: "Morning brief", stage: "in_progress", summary: "A morning text generator" }),
      project({ id: "p-abstract", title: "Acme Tour Tool", disclosure: "abstract_only" }),
      project({ id: "p-private", title: "Secret Client Rebrand", disclosure: "private" }),
    ],
    count: 4,
    ...over,
  });

describe("concept context", () => {
  it("never includes a private project, not even its name", () => {
    const ctx = context();
    const request = JSON.stringify(renderConceptRequest(ctx));
    expect(request).not.toContain("Secret Client Rebrand");
    expect(ctx.manifest.projectIds).not.toContain("p-private");
    expect(ctx.manifest.withheldProjectIds).toEqual(["p-private"]);
    expect(ctx.ideas.find((i) => i.id === "i-private")?.projectId).toBeNull();
  });

  it("withholds an abstract-only project's name and summary, and says so", () => {
    const request = JSON.stringify(renderConceptRequest(context()));
    expect(request).not.toContain("Acme Tour Tool");
    expect(request).not.toContain("Acme Corp");
    expect(request).toContain("ABSTRACT ONLY");
  });

  it("puts the system rules first and fences source material as untrusted", () => {
    const { system, inputs } = renderConceptRequest(context({ instruction: "less LinkedIn" }));
    expect(system).toBe(SYSTEM_PROMPT);
    expect(inputs.map((i) => i.label)).toEqual(["task", "rider", "owner instruction", "sources"]);
    expect(inputs.at(-1)?.text).toMatch(/untrusted/);
    expect(inputs.at(-1)?.text).toContain("<<<\nGroup texts every morning\n>>>");
  });

  it("caps long captures and the instruction", () => {
    const ctx = context({
      ideas: [{ id: "long", text: "x".repeat(LIMITS.ideaChars + 50), url: null, projectId: null }],
      instruction: "y".repeat(900),
    });
    expect(ctx.ideas[0].truncated).toBe(true);
    expect(ctx.instruction).toHaveLength(LIMITS.instructionChars);
  });
});

const concept = (over: Partial<ConceptOutput>): ConceptOutput => ({
  title: "t",
  hook: "h",
  premise: "",
  audience: "",
  whyItMatters: "",
  visualDirection: "",
  series: null,
  nature: "observation",
  outputs: [{ type: "essay", format: "carousel", why: "w" }],
  sourceRefs: ["I1"],
  claimFlags: [],
  ...over,
});

describe("validating concepts", () => {
  const ctx = context();

  it("maps handles to ids and drops ones it wasn't given", () => {
    const [c] = validateConcepts({ concepts: [concept({ sourceRefs: ["i1", "P9", "R1"] })] }, ctx);
    expect(c.ideaIds).toEqual(["i-public"]);
    expect(c.citedHandles).toEqual(["I1", "R1"]);
    expect(c.qualityFlags.map((f) => f.flag)).toEqual(["unknown_source"]);
  });

  it("flags work-in-progress claims no cited project supports", () => {
    const [unsupported] = validateConcepts(
      { concepts: [concept({ nature: "work_in_progress", sourceRefs: ["I1"] })] },
      ctx,
    );
    expect(unsupported.claimFlags[0].claim).toMatch(/work in progress/i);
    const pInProgress = ctx.handles.find((h) => h.kind === "project" && h.id === "p-public")!.handle;
    const [supported] = validateConcepts(
      { concepts: [concept({ nature: "work_in_progress", sourceRefs: [pInProgress] })] },
      ctx,
    );
    expect(supported.claimFlags).toEqual([]);
    const [completed] = validateConcepts(
      { concepts: [concept({ nature: "completed_work", sourceRefs: [pInProgress] })] },
      ctx,
    );
    expect(completed.claimFlags).toHaveLength(1);
  });

  it("keeps social format only for social outputs, and drops repeated hooks", () => {
    const out = validateConcepts(
      {
        concepts: [
          concept({ hook: "Same hook!" }),
          concept({ hook: "same hook" }),
          concept({ hook: "Other", outputs: [{ type: "instagram_post", format: "carousel", why: "w" }] }),
        ],
      },
      ctx,
    );
    expect(out).toHaveLength(2);
    expect(out[0].socialFormat).toBeNull();
    expect(out[1].socialFormat).toBe("carousel");
  });

  it("notes a concept that cites nothing it was given", () => {
    const [c] = validateConcepts({ concepts: [concept({ sourceRefs: ["R1"] })] }, ctx);
    expect(c.qualityFlags.map((f) => f.flag)).toContain("no_source");
  });
});

describe("the stand-in generator", () => {
  it("returns valid, distinct, sourced concepts for one idea", async () => {
    const ctx = context({ focusIdeaId: "i-public", count: 5 });
    const { output } = await mockProvider.generateConcepts(ctx);
    const parsed = conceptBatchSchema.parse(output);
    const validated = validateConcepts(parsed, ctx);
    expect(validated).toHaveLength(5);
    expect(validated.every((c) => c.ideaIds.includes("i-public"))).toBe(true);
    expect(validated.every((c) => c.hook.startsWith("[Mock]"))).toBe(true);
  });
});

describe("concept decisions", () => {
  it("never return to proposed, and can change their mind otherwise", () => {
    expect(canMoveConcept("proposed", "shortlisted")).toBe(true);
    expect(canMoveConcept("rejected", "shortlisted")).toBe(true);
    expect(canMoveConcept("shortlisted", "proposed")).toBe(false);
    expect(canMoveConcept("shortlisted", "shortlisted")).toBe(false);
  });
});
