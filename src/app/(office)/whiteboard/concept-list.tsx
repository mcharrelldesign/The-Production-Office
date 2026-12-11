import type { ReactNode } from "react";
import { ConceptCard } from "@/components/concepts/concept-card";
import { EmptyState, Notice } from "@/components/ui";
import type { ServerSupabase } from "@/lib/supabase/server";
import { listConcepts } from "@/lib/db/concepts";
import { describeLoadProblem } from "@/lib/db/errors";
import type { ConceptState } from "@/lib/domain/vocabulary";
import { DecisionBar } from "./decision-bar";

/** Concepts in one state, newest first, each with its decision bar. Shared with the Back Burner. */
export async function ConceptList({
  supabase,
  workspaceId,
  state,
  label,
  empty,
}: {
  supabase: ServerSupabase;
  workspaceId: string;
  state: ConceptState;
  label: string;
  empty: { title: string; body: ReactNode };
}) {
  const { concepts, failed } = await listConcepts(supabase, workspaceId, state);
  if (failed) {
    return (
      <Notice tone="attention" title="Couldn't load concepts">
        {describeLoadProblem(failed)}
      </Notice>
    );
  }
  if (!concepts.length)
    return (
      <EmptyState title={empty.title} className="max-w-content">
        {empty.body}
      </EmptyState>
    );
  return (
    <ul aria-label={label} className="flex max-w-content flex-col gap-24">
      {concepts.map((c) => (
        <li key={c.id}>
          <ConceptCard
            concept={{
              title: c.title,
              hook: c.hook,
              premise: c.premise,
              whyItMatters: c.whyItMatters,
              visualDirection: c.visualDirection,
              series: c.series ?? undefined,
              nature: c.nature,
              outputs: c.outputs.map((o) => o.type),
              format: c.outputs[0]?.format ?? undefined,
              state: c.state,
              claimFlags: c.claimFlags,
              sourceRefs: c.sources.map((s) => s.label),
              qualityNotes: c.qualityFlags.map((f) => f.detail),
              mock: c.provider === "mock",
            }}
            decisionBar={<DecisionBar id={c.id} state={c.state} title={c.title} />}
          />
        </li>
      ))}
    </ul>
  );
}
