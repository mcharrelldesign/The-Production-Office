"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireOwner } from "@/lib/auth/access";
import { normalizeEmail } from "@/lib/auth/rules";
import type { InviteState } from "./state";

/**
 * Crew management. Owner only: every action re-checks with requireOwner(), and RLS
 * refuses these writes for anyone else regardless.
 */

export async function inviteMember(_previous: InviteState, formData: FormData): Promise<InviteState> {
  const { member, supabase } = await requireOwner();
  const raw = String(formData.get("email") ?? "");
  const parsed = z.email().safeParse(normalizeEmail(raw));
  if (!parsed.success) return { email: raw, error: "That doesn't look like an email address." };
  const email = parsed.data;
  const workspaceId = member.workspace.id;

  if (email === member.email) return { email: raw, error: "That's your own address. You're already in." };

  const existing = await supabase
    .from("workspace_members")
    .select("user_id")
    .eq("workspace_id", workspaceId)
    .eq("email", email)
    .maybeSingle();
  if (existing.data) return { email: raw, error: `${email} is already in the crew.` };

  const inserted = await supabase
    .from("workspace_invitations")
    .insert({ workspace_id: workspaceId, email, invited_by: member.userId });

  if (inserted.error?.code === "23505") {
    // Invited before (pending, or removed after joining): make the invitation pending again.
    const renewed = await supabase
      .from("workspace_invitations")
      .update({ accepted_at: null, accepted_by: null, invited_by: member.userId, created_at: new Date().toISOString() })
      .eq("workspace_id", workspaceId)
      .eq("email", email);
    if (renewed.error) return { email: raw, error: "Couldn't save the invitation. Try again." };
  } else if (inserted.error) {
    return { email: raw, error: "Couldn't save the invitation. Try again." };
  }

  refresh();
  return { email: "", notice: `Invited ${email}. Send them the link; they sign in with that address.` };
}

export async function withdrawInvitation(formData: FormData): Promise<void> {
  const { member, supabase } = await requireOwner();
  const id = z.uuid().safeParse(formData.get("invitationId"));
  if (!id.success) return;
  await supabase
    .from("workspace_invitations")
    .delete()
    .eq("id", id.data)
    .eq("workspace_id", member.workspace.id)
    .is("accepted_at", null);
  refresh();
}

export async function removeMember(formData: FormData): Promise<void> {
  const { member, supabase } = await requireOwner();
  const userId = z.uuid().safeParse(formData.get("userId"));
  if (!userId.success || userId.data === member.userId) return;
  // RLS only lets the owner delete editor rows. Their invitation stays accepted, so they
  // can't rejoin unless invited again.
  await supabase
    .from("workspace_members")
    .delete()
    .eq("workspace_id", member.workspace.id)
    .eq("user_id", userId.data)
    .eq("role", "editor");
  refresh();
}
