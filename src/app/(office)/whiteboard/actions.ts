"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireMember } from "@/lib/auth/access";
import { CONCEPT_COUNT } from "@/lib/ai/schemas";
import { LIMITS } from "@/lib/ai/context";
import { generateConcepts } from "@/lib/editorial/generate-concepts";
import { canMoveConcept } from "@/lib/domain/concepts";
import type { ConceptState } from "@/lib/domain/vocabulary";
import type { GenerateState } from "./state";

/**
 * The Whiteboard. Any member can generate and decide; RLS enforces the same. Every
 * decision is also written to the append-only feedback log.
 */

const generateSchema = z.object({
  idea: z.union([z.literal(""), z.uuid()]),
  count: z.coerce.number().int().min(CONCEPT_COUNT.min).max(CONCEPT_COUNT.max),
  instruction: z.string().trim().max(LIMITS.instructionChars),
  key: z.string().min(8).max(80),
});

export async function generateAction(previous: GenerateState, formData: FormData): Promise<GenerateState> {
  const { member, supabase } = await requireMember();
  const values = {
    idea: String(formData.get("idea") ?? ""),
    count: String(formData.get("count") ?? ""),
    instruction: String(formData.get("instruction") ?? ""),
  };
  const parsed = generateSchema.safeParse({ ...values, key: formData.get("key") });
  if (!parsed.success) {
    return { values, nextKey: previous.nextKey, error: "Check the choices: 1 to 6 concepts, and a short instruction." };
  }

  const result = await generateConcepts(supabase, member, {
    focusIdeaId: parsed.data.idea || null,
    count: parsed.data.count,
    instruction: parsed.data.instruction || null,
    idempotencyKey: parsed.data.key,
  });
  refresh();
  const nextKey = crypto.randomUUID();
  if (!result.ok) return { values, nextKey, error: result.error };
  if (result.reused) return { nextKey, notice: "Already generated. The concepts are below." };
  return {
    nextKey,
    notice: `${result.created} new ${result.created === 1 ? "concept" : "concepts"} awaiting a decision.`,
  };
}

const decisionSchema = z.object({
  conceptId: z.uuid(),
  to: z.enum(["shortlisted", "marinating", "rejected"]),
  from: z.enum(["proposed", "shortlisted", "marinating", "rejected"]),
  note: z.string().trim().max(2000),
});

export async function decideConcept(formData: FormData): Promise<void> {
  const { member, supabase } = await requireMember();
  const parsed = decisionSchema.safeParse({
    conceptId: formData.get("conceptId"),
    to: formData.get("to"),
    from: formData.get("from"),
    note: formData.get("note") ?? "",
  });
  if (!parsed.success || !canMoveConcept(parsed.data.from as ConceptState, parsed.data.to)) return;
  const { conceptId, to, from, note } = parsed.data;

  // Only move it if it's still where the person saw it, so two people can't silently overwrite.
  const moved = await supabase
    .from("concepts")
    .update({ state: to })
    .eq("id", conceptId)
    .eq("workspace_id", member.workspace.id)
    .eq("state", from)
    .select("id");
  if (moved.error || !moved.data?.length) {
    refresh();
    return;
  }
  await supabase
    .from("feedback")
    .insert({ workspace_id: member.workspace.id, concept_id: conceptId, decision: to, note: note || null });
  refresh();
}
