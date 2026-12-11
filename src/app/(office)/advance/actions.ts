"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireMember } from "@/lib/auth/access";
import { describeSaveError, newProjectSchema, normalizeTags, parseCapture } from "@/lib/domain/ideas";
import type { ServerSupabase } from "@/lib/supabase/server";
import type { CaptureState, EditState } from "./state";

/**
 * The Advance. Any member (owner or editor) can capture and edit; RLS enforces the
 * same rule at the database. Capture text is stored as-is and treated as untrusted:
 * it is only ever rendered as text, and nothing here acts on what it says.
 */

export async function captureIdea(_previous: CaptureState, formData: FormData): Promise<CaptureState> {
  const { member, supabase } = await requireMember();
  const text = String(formData.get("text") ?? "");
  const url = String(formData.get("url") ?? "");
  const parsed = parseCapture({ text, url });
  if (!parsed.ok) return { text, url, errors: parsed.errors };

  const { error } = await supabase
    .from("ideas")
    .insert({ workspace_id: member.workspace.id, raw_text: parsed.value.text, source_url: parsed.value.url });
  if (error) {
    console.error("advance.capture failed", { code: error.code });
    return { text, url, errors: { form: describeSaveError(error) } };
  }

  refresh();
  return { text: "", url: "", notice: "Captured. It's in the inbox." };
}

const ideaId = z.uuid();
const stateSchema = z.enum(["inbox", "marinating", "archived"]);

export async function moveIdea(formData: FormData): Promise<void> {
  const { member, supabase } = await requireMember();
  const id = ideaId.safeParse(formData.get("ideaId"));
  const state = stateSchema.safeParse(formData.get("state"));
  if (!id.success || !state.success) return;
  await supabase.from("ideas").update({ state: state.data }).eq("id", id.data).eq("workspace_id", member.workspace.id);
  refresh();
}

/** Only archived ideas can be deleted, so a stray click in the inbox can't lose anything. */
export async function deleteIdea(formData: FormData): Promise<void> {
  const { member, supabase } = await requireMember();
  const id = ideaId.safeParse(formData.get("ideaId"));
  if (!id.success) return;
  await supabase
    .from("ideas")
    .delete()
    .eq("id", id.data)
    .eq("workspace_id", member.workspace.id)
    .eq("state", "archived");
  refresh();
}

export async function updateIdea(_previous: EditState, formData: FormData): Promise<EditState> {
  const { member, supabase } = await requireMember();
  const workspaceId = member.workspace.id;
  const values = {
    text: String(formData.get("text") ?? ""),
    url: String(formData.get("url") ?? ""),
    tags: String(formData.get("tags") ?? ""),
  };
  const id = ideaId.safeParse(formData.get("ideaId"));
  if (!id.success) return { values, errors: { form: "That idea couldn't be found." } };

  const capture = parseCapture({ text: formData.get("text"), url: formData.get("url") });
  const projectChoice = String(formData.get("project") ?? "");
  const errors: EditState["errors"] = capture.ok ? {} : { ...capture.errors };

  let projectId: string | null = null;
  if (projectChoice === "new") {
    const project = newProjectSchema.safeParse({
      title: formData.get("projectTitle"),
      stage: formData.get("projectStage"),
      disclosure: formData.get("projectDisclosure"),
    });
    if (!project.success) {
      errors.projectTitle =
        project.error.issues.find((i) => i.path[0] === "title")?.message ?? "Check the project details.";
    } else if (capture.ok) {
      const created = await createProject(supabase, workspaceId, project.data);
      if ("error" in created) errors.projectTitle = created.error;
      else projectId = created.id;
    }
  } else if (projectChoice) {
    const parsedProject = ideaId.safeParse(projectChoice);
    if (!parsedProject.success) errors.form = "Pick a project from the list.";
    else projectId = parsedProject.data;
  }

  if (!capture.ok || Object.keys(errors).length) return { values, errors };

  const updated = await supabase
    .from("ideas")
    .update({ raw_text: capture.value.text, source_url: capture.value.url, project_id: projectId })
    .eq("id", id.data)
    .eq("workspace_id", workspaceId);
  if (updated.error) {
    console.error("advance.update failed", { code: updated.error.code });
    return { values, errors: { form: describeSaveError(updated.error) } };
  }

  const tagged = await replaceTags(supabase, workspaceId, id.data, normalizeTags(String(formData.get("tags") ?? "")));
  if (!tagged) return { values, errors: { form: "Saved, but the tags didn't update. Try again." } };

  refresh();
  return { saved: Date.now() };
}

async function createProject(
  supabase: ServerSupabase,
  workspaceId: string,
  project: { title: string; stage: string; disclosure: string },
): Promise<{ id: string } | { error: string }> {
  const { data, error } = await supabase
    .from("projects")
    .insert({ workspace_id: workspaceId, ...project })
    .select("id")
    .single();
  if (error?.code === "23505") return { error: "There's already a project with that name. Pick it from the list." };
  if (error || !data) return { error: "Couldn't create the project. Try again." };
  return { id: data.id };
}

/** Makes the idea's tags exactly `names`, creating any tags that don't exist yet. */
async function replaceTags(supabase: ServerSupabase, workspaceId: string, ideaIdValue: string, names: string[]) {
  if (names.length) {
    const upsert = await supabase.from("tags").upsert(
      names.map((name) => ({ workspace_id: workspaceId, name })),
      { onConflict: "workspace_id,name", ignoreDuplicates: true },
    );
    if (upsert.error) return false;
  }
  const tags = names.length
    ? await supabase.from("tags").select("id").eq("workspace_id", workspaceId).in("name", names)
    : { data: [] as { id: string }[], error: null };
  if (tags.error) return false;

  const cleared = await supabase.from("idea_tags").delete().eq("idea_id", ideaIdValue).eq("workspace_id", workspaceId);
  if (cleared.error) return false;
  if (!tags.data.length) return true;
  const linked = await supabase
    .from("idea_tags")
    .insert(tags.data.map((tag) => ({ workspace_id: workspaceId, idea_id: ideaIdValue, tag_id: tag.id })));
  return !linked.error;
}
