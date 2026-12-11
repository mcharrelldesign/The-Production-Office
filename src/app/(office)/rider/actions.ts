"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireOwner } from "@/lib/auth/access";
import { fieldErrors, riderEntrySchema } from "@/lib/domain/rider";
import { PROVISIONAL_RIDER } from "@/lib/domain/rider-seed";
import type { ServerSupabase } from "@/lib/supabase/server";
import type { RiderFormState } from "./state";

/**
 * The Rider. Owner only: every action re-checks with requireOwner(), and RLS refuses
 * these writes for editors regardless. Content changes always add a new version.
 */

const uuid = z.uuid();

function submitted(formData: FormData) {
  const read = (key: string) => String(formData.get(key) ?? "");
  return { title: read("title"), kind: read("kind"), body: read("body"), status: read("status"), note: read("note") };
}

function readEntryForm(formData: FormData) {
  return riderEntrySchema.safeParse({
    title: formData.get("title") ?? "",
    kind: formData.get("kind") ?? "",
    body: formData.get("body") ?? "",
    status: formData.get("status") ?? "",
    note: formData.get("note") ?? "",
  });
}

async function saveVersion(
  supabase: ServerSupabase,
  workspaceId: string,
  entryId: string,
  version: { body: string; status: string; note: string | null },
) {
  // The trigger numbers versions; a simultaneous save can collide on the number once.
  for (let attempt = 0; attempt < 2; attempt++) {
    const { error } = await supabase
      .from("rider_entry_versions")
      .insert({ workspace_id: workspaceId, entry_id: entryId, ...version });
    if (!error) return null;
    if (error.code !== "23505") return error;
  }
  return { code: "23505" };
}

export async function createRiderEntry(_previous: RiderFormState, formData: FormData): Promise<RiderFormState> {
  const { member, supabase } = await requireOwner();
  const parsed = readEntryForm(formData);
  if (!parsed.success) return { values: submitted(formData), errors: fieldErrors(parsed.error) };
  const { title, kind, body, status, note } = parsed.data;
  const workspaceId = member.workspace.id;

  const last = await supabase
    .from("rider_entries")
    .select("position")
    .eq("workspace_id", workspaceId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const entry = await supabase
    .from("rider_entries")
    .insert({ workspace_id: workspaceId, title, kind, position: (last.data?.position ?? 0) + 1 })
    .select("id")
    .single();
  if (entry.error?.code === "23505")
    return { values: submitted(formData), errors: { title: "There's already an entry with that title." } };
  if (entry.error || !entry.data)
    return { values: submitted(formData), errors: { form: "Couldn't add the entry. Try again." } };

  const failed = await saveVersion(supabase, workspaceId, entry.data.id, { body, status, note });
  if (failed)
    return {
      values: submitted(formData),
      errors: { form: "The entry was added, but its text didn't save. Open it and try again." },
    };

  refresh();
  return { saved: Date.now() };
}

/** Edits the shell (title, section) and, if the text or status changed, adds a version. */
export async function updateRiderEntry(_previous: RiderFormState, formData: FormData): Promise<RiderFormState> {
  const { member, supabase } = await requireOwner();
  const id = uuid.safeParse(formData.get("entryId"));
  if (!id.success) return { values: submitted(formData), errors: { form: "That entry couldn't be found." } };
  const parsed = readEntryForm(formData);
  if (!parsed.success) return { values: submitted(formData), errors: fieldErrors(parsed.error) };
  const { title, kind, body, status, note } = parsed.data;
  const workspaceId = member.workspace.id;

  const shell = await supabase
    .from("rider_entries")
    .update({ title, kind })
    .eq("id", id.data)
    .eq("workspace_id", workspaceId)
    .select("id, rider_entry_versions(body, status, version_number)")
    .order("version_number", { referencedTable: "rider_entry_versions", ascending: false })
    .limit(1, { referencedTable: "rider_entry_versions" })
    .maybeSingle();
  if (shell.error?.code === "23505")
    return { values: submitted(formData), errors: { title: "There's already an entry with that title." } };
  if (shell.error || !shell.data) return { values: submitted(formData), errors: { form: "Couldn't save. Try again." } };

  const current = shell.data.rider_entry_versions[0];
  if (!current || current.body !== body || current.status !== status || note) {
    const failed = await saveVersion(supabase, workspaceId, id.data, { body, status, note });
    if (failed) return { values: submitted(formData), errors: { form: "Couldn't save the new version. Try again." } };
  }

  refresh();
  return { saved: Date.now() };
}

/** Approve the current text as-is: a new, approved version, so the provisional one stays on record. */
export async function approveRiderEntry(formData: FormData): Promise<void> {
  const { member, supabase } = await requireOwner();
  const id = uuid.safeParse(formData.get("entryId"));
  const versionId = uuid.safeParse(formData.get("versionId"));
  if (!id.success || !versionId.success) return;
  const { data: version } = await supabase
    .from("rider_entry_versions")
    .select("body, status")
    .eq("id", versionId.data)
    .eq("entry_id", id.data)
    .eq("workspace_id", member.workspace.id)
    .maybeSingle();
  if (!version || version.status === "approved") return;
  await saveVersion(supabase, member.workspace.id, id.data, {
    body: version.body,
    status: "approved",
    note: "Approved",
  });
  refresh();
}

/** Bring back an older version's text as the newest version (provisional, for review). */
export async function restoreRiderVersion(formData: FormData): Promise<void> {
  const { member, supabase } = await requireOwner();
  const id = uuid.safeParse(formData.get("entryId"));
  const versionId = uuid.safeParse(formData.get("versionId"));
  if (!id.success || !versionId.success) return;
  const { data: version } = await supabase
    .from("rider_entry_versions")
    .select("body, version_number")
    .eq("id", versionId.data)
    .eq("entry_id", id.data)
    .eq("workspace_id", member.workspace.id)
    .maybeSingle();
  if (!version) return;
  await saveVersion(supabase, member.workspace.id, id.data, {
    body: version.body,
    status: "provisional",
    note: `Restored from version ${version.version_number}`,
  });
  refresh();
}

export async function setRiderEntryArchived(formData: FormData): Promise<void> {
  const { member, supabase } = await requireOwner();
  const id = uuid.safeParse(formData.get("entryId"));
  if (!id.success) return;
  const archive = formData.get("archive") === "true";
  await supabase
    .from("rider_entries")
    .update({ archived_at: archive ? new Date().toISOString() : null })
    .eq("id", id.data)
    .eq("workspace_id", member.workspace.id);
  refresh();
}

/** Seed the brief's provisional direction. Only into an empty Rider, so it can't duplicate. */
export async function seedProvisionalRider(): Promise<void> {
  const { member, supabase } = await requireOwner();
  const workspaceId = member.workspace.id;
  const existing = await supabase
    .from("rider_entries")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId);
  if (existing.error || (existing.count ?? 0) > 0) return;

  for (const [index, seed] of PROVISIONAL_RIDER.entries()) {
    const entry = await supabase
      .from("rider_entries")
      .insert({ workspace_id: workspaceId, title: seed.title, kind: seed.kind, position: index + 1 })
      .select("id")
      .single();
    if (entry.error || !entry.data) continue;
    await saveVersion(supabase, workspaceId, entry.data.id, {
      body: seed.body,
      status: "provisional",
      note: "Provisional direction from the product brief",
    });
  }
  refresh();
}
