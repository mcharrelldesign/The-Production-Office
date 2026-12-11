import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";
import type { DbProblem } from "./errors";
import type { ConceptState, NatureKey, OutputTypeKey, SeriesKey, SocialFormatKey } from "@/lib/domain/vocabulary";

/** Reads for the Whiteboard and the Back Burner. RLS scopes everything to the office. */

export type ConceptRow = {
  id: string;
  title: string;
  hook: string;
  premise: string;
  audience: string;
  whyItMatters: string;
  visualDirection: string;
  series: SeriesKey | null;
  nature: NatureKey;
  outputs: { type: OutputTypeKey; format: SocialFormatKey | null; why: string }[];
  claimFlags: { claim: string; reason: string }[];
  qualityFlags: { flag: string; detail: string }[];
  state: ConceptState;
  createdAt: string;
  provider: string;
  sources: { kind: "idea" | "project"; id: string; label: string }[];
};

const CONCEPT_FIELDS = `id, title, hook, premise, audience, why_it_matters, visual_direction, series, nature, outputs,
  claim_flags, quality_flags, state, created_at,
  run:generation_runs(provider),
  concept_sources(idea:ideas(id, raw_text), project:projects(id, title, disclosure))`;

function excerpt(text: string, max = 70) {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max)}…` : flat;
}

export async function listConcepts(
  supabase: ServerSupabase,
  workspaceId: string,
  state: ConceptState,
): Promise<{ concepts: ConceptRow[]; failed: false | DbProblem }> {
  const { data, error } = await supabase
    .from("concepts")
    .select(CONCEPT_FIELDS)
    .eq("workspace_id", workspaceId)
    .eq("state", state)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) {
    console.error("concepts.list failed", { code: error.code });
    return { concepts: [], failed: error };
  }
  return {
    failed: false,
    concepts: data.map((row) => ({
      id: row.id,
      title: row.title,
      hook: row.hook,
      premise: row.premise,
      audience: row.audience,
      whyItMatters: row.why_it_matters,
      visualDirection: row.visual_direction,
      series: row.series as SeriesKey | null,
      nature: row.nature as NatureKey,
      outputs: row.outputs as ConceptRow["outputs"],
      claimFlags: row.claim_flags as ConceptRow["claimFlags"],
      qualityFlags: row.quality_flags as ConceptRow["qualityFlags"],
      state: row.state as ConceptState,
      createdAt: row.created_at,
      provider: row.run?.provider ?? "unknown",
      sources: row.concept_sources.flatMap((s): ConceptRow["sources"] => {
        if (s.idea) return [{ kind: "idea" as const, id: s.idea.id, label: `“${excerpt(s.idea.raw_text)}”` }];
        if (s.project)
          return [
            {
              kind: "project" as const,
              id: s.project.id,
              label: s.project.disclosure === "abstract_only" ? `${s.project.title} (abstract only)` : s.project.title,
            },
          ];
        return [];
      }),
    })),
  };
}

export async function countConcepts(
  supabase: ServerSupabase,
  workspaceId: string,
): Promise<Record<ConceptState, number>> {
  const count = async (state: ConceptState) => {
    const { count: n } = await supabase
      .from("concepts")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("state", state);
    return n ?? 0;
  };
  const [proposed, shortlisted, marinating, rejected] = await Promise.all([
    count("proposed"),
    count("shortlisted"),
    count("marinating"),
    count("rejected"),
  ]);
  return { proposed, shortlisted, marinating, rejected };
}

export type RunRow = {
  id: string;
  provider: string;
  state: "running" | "succeeded" | "failed";
  error: string | null;
  createdAt: string;
  concepts: number;
  model: string;
  usage: { inputTokens?: number; outputTokens?: number; costUsd?: number } | null;
};

export async function recentRuns(supabase: ServerSupabase, workspaceId: string, limit = 5): Promise<RunRow[]> {
  const { data } = await supabase
    .from("generation_runs")
    .select("id, provider, model, usage, state, error_summary, created_at, concepts(count)")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).map((r) => ({
    id: r.id,
    provider: r.provider,
    state: r.state as RunRow["state"],
    error: r.error_summary,
    createdAt: r.created_at,
    model: r.model,
    usage: r.usage as RunRow["usage"],
    concepts: (r.concepts as unknown as { count: number }[])[0]?.count ?? 0,
  }));
}

/** Ideas you can generate from: inbox and marinating, newest first. */
export async function ideaChoices(supabase: ServerSupabase, workspaceId: string) {
  const { data } = await supabase
    .from("ideas")
    .select("id, raw_text")
    .eq("workspace_id", workspaceId)
    .in("state", ["inbox", "marinating"])
    .order("created_at", { ascending: false })
    .limit(50);
  return (data ?? []).map((i) => ({ id: i.id, label: excerpt(i.raw_text, 80) }));
}
