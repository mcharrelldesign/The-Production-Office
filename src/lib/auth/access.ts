import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { env } from "@/lib/config/env";
import { createServerSupabase, type ServerSupabase } from "@/lib/supabase/server";
import { isOwnerEmail } from "./rules";

/**
 * Data access layer for identity. Every protected page, action and route handler calls
 * requireMember() (or requireOwner() for administration), even though the proxy already
 * checks for a session. Authorization lives next to the data, and RLS enforces it again.
 */

export type Role = "owner" | "editor";
export type Workspace = { id: string; name: string; timezone: string };
export type Member = { userId: string; email: string; role: Role; workspace: Workspace };
type Access = { member: Member; supabase: ServerSupabase };

const WORKSPACE_FIELDS = "id, name, timezone";

/** The owner's workspace, created on their first sign-in. Safe to call concurrently. */
export async function ensureOwnerWorkspace(supabase: ServerSupabase, userId: string): Promise<Workspace> {
  const existing = await supabase.from("workspaces").select(WORKSPACE_FIELDS).eq("owner_id", userId).maybeSingle();
  if (existing.error) throw new Error("Couldn't load the workspace.", { cause: existing.error });
  if (existing.data) return existing.data;

  const created = await supabase
    .from("workspaces")
    .insert({ owner_id: userId, timezone: env().APP_TIMEZONE })
    .select(WORKSPACE_FIELDS)
    .single();
  if (!created.error) return created.data;

  // Another request created it first.
  if (created.error.code === "23505") {
    const again = await supabase.from("workspaces").select(WORKSPACE_FIELDS).eq("owner_id", userId).single();
    if (again.data) return again.data;
  }
  throw new Error("Couldn't create the workspace.", { cause: created.error });
}

/**
 * Everything that has to happen right after a successful sign-in: accept any pending
 * invitations, and give the owner their workspace on first visit.
 */
export async function completeSignIn(supabase: ServerSupabase, userId: string, email: string): Promise<void> {
  const accepted = await supabase.rpc("accept_invitations");
  if (accepted.error) throw new Error("Couldn't accept invitations.", { cause: accepted.error });
  if (isOwnerEmail(email, env().APP_OWNER_EMAIL)) await ensureOwnerWorkspace(supabase, userId);
}

async function findMembership(supabase: ServerSupabase, userId: string) {
  const { data, error } = await supabase
    .from("workspace_members")
    .select(`role, email, workspace:workspaces (${WORKSPACE_FIELDS})`)
    .eq("user_id", userId)
    .order("role", { ascending: false }) // 'owner' sorts before 'editor' descending
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("Couldn't load your membership.", { cause: error });
  return data;
}

/**
 * The signed-in member plus a request-scoped Supabase client. Redirects to sign-in when
 * there's no valid session, and to a no-access notice when the person isn't (or is no
 * longer) a member. Deduplicated per request.
 */
export const requireMember = cache(async (): Promise<Access> => {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub || typeof claims.email !== "string") redirect("/sign-in");

  let membership = await findMembership(supabase, claims.sub);
  if (!membership) {
    // First visit after an invitation, or the owner before their workspace exists.
    await completeSignIn(supabase, claims.sub, claims.email);
    membership = await findMembership(supabase, claims.sub);
  }
  if (!membership?.workspace) redirect("/sign-in?error=no-access");

  return {
    member: {
      userId: claims.sub,
      email: membership.email,
      role: membership.role as Role,
      workspace: membership.workspace,
    },
    supabase,
  };
});

/** Like requireMember(), but only the owner gets through; members go back to the Office. */
export async function requireOwner(): Promise<Access> {
  const access = await requireMember();
  if (access.member.role !== "owner") redirect("/office");
  return access;
}
