import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { env } from "@/lib/config/env";
import { createServerSupabase, type ServerSupabase } from "@/lib/supabase/server";
import { isOwnerEmail } from "./rules";

/**
 * Data access layer for identity. Every protected page, action and route handler
 * calls requireOwner(), even though the proxy already redirects. Authorization lives
 * next to the data, not only at the edge.
 */

export type Workspace = { id: string; name: string; timezone: string };
export type Owner = { userId: string; email: string; workspace: Workspace };

/** Find the owner's workspace, creating it on first sign-in. Safe to call concurrently. */
export async function ensureWorkspace(supabase: ServerSupabase, userId: string): Promise<Workspace> {
  const select = "id, name, timezone";
  const existing = await supabase.from("workspaces").select(select).eq("owner_id", userId).maybeSingle();
  if (existing.error) throw new Error("Couldn't load the workspace.", { cause: existing.error });
  if (existing.data) return existing.data;

  const created = await supabase
    .from("workspaces")
    .insert({ owner_id: userId, timezone: env().APP_TIMEZONE })
    .select(select)
    .single();
  if (!created.error) return created.data;

  // Another request created it first.
  if (created.error.code === "23505") {
    const again = await supabase.from("workspaces").select(select).eq("owner_id", userId).single();
    if (again.data) return again.data;
  }
  throw new Error("Couldn't create the workspace.", { cause: created.error });
}

/**
 * The signed-in owner plus a request-scoped Supabase client. Redirects to sign-in when
 * there's no valid session, and away when the session belongs to anyone else.
 * Deduplicated per request.
 */
export const requireOwner = cache(async (): Promise<{ owner: Owner; supabase: ServerSupabase }> => {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) redirect("/sign-in");
  if (!isOwnerEmail(claims.email, env().APP_OWNER_EMAIL)) redirect("/sign-in?error=not-owner");

  const workspace = await ensureWorkspace(supabase, claims.sub);
  return { owner: { userId: claims.sub, email: claims.email as string, workspace }, supabase };
});
