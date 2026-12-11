import "server-only";
import type { Member } from "@/lib/auth/access";
import { buildConceptContext, type IdeaInput, type ProjectInput, type RiderInput } from "@/lib/ai/context";
import { conceptProvider, ProviderError } from "@/lib/ai/providers";
import { CONCEPT_PROMPT_VERSION, conceptBatchSchema } from "@/lib/ai/schemas";
import { validateConcepts } from "@/lib/ai/validate";
import { listRiderEntries } from "@/lib/db/rider";
import type { Disclosure, ProjectKind, ProjectStage } from "@/lib/domain/vocabulary";
import type { ServerSupabase } from "@/lib/supabase/server";

/**
 * generate_concepts, end to end (architecture: only lib/editorial touches both the
 * database and a provider):
 *
 *   limits → run record → context → provider → schema → validation → concepts + sources
 *
 * A run is marked failed, with a short reason, whenever anything goes wrong; nothing
 * partial is saved as a success. Logs carry codes and counts only, never content.
 */

export const DAILY_RUN_LIMIT = 20;
const PROVIDER_TIMEOUT_MS = 90_000;

export type GenerateRequest = {
  focusIdeaId: string | null;
  count: number;
  instruction: string | null;
  idempotencyKey: string;
};

export type GenerateResult =
  { ok: true; runId: string; created: number; reused: boolean } | { ok: false; error: string };

export async function generateConcepts(
  supabase: ServerSupabase,
  member: Member,
  request: GenerateRequest,
): Promise<GenerateResult> {
  const workspaceId = member.workspace.id;

  // Same submission twice (double click, retry): return the first run instead of a second batch.
  const existing = await supabase
    .from("generation_runs")
    .select("id, state")
    .eq("workspace_id", workspaceId)
    .eq("idempotency_key", request.idempotencyKey)
    .maybeSingle();
  if (existing.data) {
    return existing.data.state === "failed"
      ? { ok: false, error: "That request already failed. Start a new one." }
      : { ok: true, runId: existing.data.id, created: 0, reused: true };
  }

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const recent = await supabase
    .from("generation_runs")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .gte("created_at", since);
  if ((recent.count ?? 0) >= DAILY_RUN_LIMIT) {
    return {
      ok: false,
      error: `That's ${DAILY_RUN_LIMIT} generations in the last 24 hours, the daily limit. Try again later.`,
    };
  }

  let provider;
  try {
    provider = conceptProvider();
  } catch (error) {
    return { ok: false, error: error instanceof ProviderError ? error.message : "The generator isn't configured." };
  }

  const inputs = await loadInputs(supabase, workspaceId, request.focusIdeaId);
  if ("error" in inputs) return { ok: false, error: inputs.error };

  const context = buildConceptContext({
    ...inputs,
    instruction: request.instruction,
    count: request.count,
    focusIdeaId: request.focusIdeaId,
  });

  const run = await supabase
    .from("generation_runs")
    .insert({
      workspace_id: workspaceId,
      task: "generate_concepts",
      provider: provider.name,
      model: provider.model,
      prompt_version: CONCEPT_PROMPT_VERSION,
      request: { focusIdeaId: request.focusIdeaId, count: request.count, hasInstruction: Boolean(request.instruction) },
      context_manifest: context.manifest,
      idempotency_key: request.idempotencyKey,
    })
    .select("id")
    .single();
  if (run.error?.code === "23505") return { ok: true, runId: "", created: 0, reused: true };
  if (run.error || !run.data) {
    console.error("generate.run_insert failed", { code: run.error?.code });
    return { ok: false, error: "Couldn't start the run. Try again." };
  }
  const runId = run.data.id;

  const fail = async (message: string, code: string) => {
    console.error("generate.failed", { runId, code });
    await supabase
      .from("generation_runs")
      .update({ state: "failed", error_summary: message.slice(0, 500), finished_at: new Date().toISOString() })
      .eq("id", runId);
    return { ok: false as const, error: message };
  };

  let raw: Awaited<ReturnType<typeof provider.generateConcepts>>;
  try {
    raw = await Promise.race([
      provider.generateConcepts(context),
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new ProviderError("The generator took too long. Try again.", true)),
          PROVIDER_TIMEOUT_MS,
        ),
      ),
    ]);
  } catch (error) {
    return fail(error instanceof ProviderError ? error.message : "The generator failed. Try again.", "provider");
  }

  const parsed = conceptBatchSchema.safeParse(raw.output);
  if (!parsed.success)
    return fail("The generator returned something in the wrong shape. Nothing was saved. Try again.", "schema");

  const concepts = validateConcepts(parsed.data, context).slice(0, request.count);
  if (!concepts.length) return fail("The generator returned no usable concepts. Try again.", "empty");

  const rows = concepts.map((c) => ({ id: crypto.randomUUID(), concept: c }));
  const inserted = await supabase.from("concepts").insert(
    rows.map(({ id, concept: c }) => ({
      id,
      workspace_id: workspaceId,
      generation_run_id: runId,
      title: c.title,
      hook: c.hook,
      premise: c.premise,
      audience: c.audience,
      why_it_matters: c.whyItMatters,
      visual_direction: c.visualDirection,
      series: c.series,
      nature: c.nature,
      outputs: c.outputs,
      primary_output: c.primaryOutput,
      social_format: c.socialFormat,
      claim_flags: c.claimFlags,
      quality_flags: c.qualityFlags,
    })),
  );
  if (inserted.error) return fail("Couldn't save the concepts. Try again.", inserted.error.code ?? "insert");

  const sources = rows.flatMap(({ id, concept: c }) => [
    ...c.ideaIds.map((ideaId) => ({ workspace_id: workspaceId, concept_id: id, idea_id: ideaId })),
    ...c.projectIds.map((projectId) => ({ workspace_id: workspaceId, concept_id: id, project_id: projectId })),
  ]);
  if (sources.length) {
    const linked = await supabase.from("concept_sources").insert(sources);
    if (linked.error) console.error("generate.sources failed", { runId, code: linked.error.code });
  }

  await supabase
    .from("generation_runs")
    .update({ state: "succeeded", usage: raw.usage ?? null, finished_at: new Date().toISOString() })
    .eq("id", runId);
  return { ok: true, runId, created: rows.length, reused: false };
}

async function loadInputs(
  supabase: ServerSupabase,
  workspaceId: string,
  focusIdeaId: string | null,
): Promise<{ rider: RiderInput[]; ideas: IdeaInput[]; projects: ProjectInput[] } | { error: string }> {
  const { entries, failed } = await listRiderEntries(supabase, workspaceId);
  if (failed) return { error: "Couldn't read the Rider. Try again." };
  const rider: RiderInput[] = entries
    .filter((e) => !e.archivedAt && e.current)
    .map((e) => ({
      versionId: e.current!.id,
      entryId: e.id,
      title: e.title,
      kind: e.kind,
      body: e.current!.body,
      status: e.current!.status,
    }));

  let ideaQuery = supabase
    .from("ideas")
    .select("id, raw_text, source_url, project_id, project:projects(disclosure)")
    .eq("workspace_id", workspaceId);
  ideaQuery = focusIdeaId
    ? ideaQuery.eq("id", focusIdeaId)
    : ideaQuery.in("state", ["inbox", "marinating"]).order("created_at", { ascending: false }).limit(24);
  const ideaRows = await ideaQuery;
  if (ideaRows.error) return { error: "Couldn't read the ideas. Try again." };
  if (focusIdeaId && !ideaRows.data.length) return { error: "That idea couldn't be found. It may have been deleted." };

  // In a batch, ideas filed under a private project stay out entirely. A chosen idea goes in
  // (you picked it), but its private project never does.
  const ideas: IdeaInput[] = ideaRows.data
    .filter((row) => focusIdeaId || (row.project as { disclosure: Disclosure } | null)?.disclosure !== "private")
    .map((row) => ({ id: row.id, text: row.raw_text, url: row.source_url, projectId: row.project_id }));

  const projectIds = [...new Set(ideas.map((i) => i.projectId).filter((id): id is string => Boolean(id)))];
  let projects: ProjectInput[] = [];
  if (projectIds.length) {
    const projectRows = await supabase
      .from("projects")
      .select("id, title, kind, stage, disclosure, summary, verified_facts")
      .eq("workspace_id", workspaceId)
      .in("id", projectIds);
    if (projectRows.error) return { error: "Couldn't read the projects. Try again." };
    projects = projectRows.data.map((p) => ({
      id: p.id,
      title: p.title,
      kind: p.kind as ProjectKind,
      stage: p.stage as ProjectStage,
      disclosure: p.disclosure as Disclosure,
      summary: p.summary,
      verifiedFacts: p.verified_facts,
    }));
  }
  return { rider, ideas, projects };
}
