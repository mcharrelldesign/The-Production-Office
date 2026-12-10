import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";
import type { Disclosure, IdeaState, ProjectStage } from "@/lib/domain/vocabulary";

/**
 * Reads for the Advance and the Back Burner. RLS scopes every query to offices the
 * signed-in person belongs to; the explicit workspace filter keeps intent obvious.
 */

export type ProjectSummary = { id: string; title: string; stage: ProjectStage; disclosure: Disclosure };

export type IdeaRow = {
  id: string;
  text: string;
  url: string | null;
  state: IdeaState;
  createdAt: string;
  createdBy: string | null;
  project: ProjectSummary | null;
  tags: string[];
};

export async function listIdeas(
  supabase: ServerSupabase,
  workspaceId: string,
  { state, query }: { state: IdeaState; query?: string },
): Promise<{ ideas: IdeaRow[]; failed: false | { code?: string; message?: string } }> {
  let request = supabase
    .from("ideas")
    .select(
      "id, raw_text, source_url, state, created_at, created_by, project:projects(id, title, stage, disclosure), idea_tags(tag:tags(name))",
    )
    .eq("workspace_id", workspaceId)
    .eq("state", state)
    .order("created_at", { ascending: false })
    .limit(200);
  if (query) request = request.textSearch("search", query, { type: "websearch", config: "english" });

  const { data, error } = await request;
  if (error) {
    console.error("advance.list failed", { code: error.code });
    return { ideas: [], failed: error };
  }
  return {
    failed: false,
    ideas: data.map((row) => ({
      id: row.id,
      text: row.raw_text,
      url: row.source_url,
      state: row.state as IdeaState,
      createdAt: row.created_at,
      createdBy: row.created_by,
      project: row.project as ProjectSummary | null,
      tags: row.idea_tags
        .map((link) => link.tag?.name)
        .filter((name): name is string => Boolean(name))
        .sort(),
    })),
  };
}

export async function countIdeas(supabase: ServerSupabase, workspaceId: string): Promise<Record<IdeaState, number>> {
  const count = async (state: IdeaState) => {
    const { count: n } = await supabase
      .from("ideas")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("state", state);
    return n ?? 0;
  };
  const [inbox, marinating, archived] = await Promise.all([count("inbox"), count("marinating"), count("archived")]);
  return { inbox, marinating, archived };
}

export async function listProjects(supabase: ServerSupabase, workspaceId: string): Promise<ProjectSummary[]> {
  const { data } = await supabase
    .from("projects")
    .select("id, title, stage, disclosure")
    .eq("workspace_id", workspaceId)
    .neq("stage", "archived")
    .order("title");
  return (data ?? []) as ProjectSummary[];
}

/** user_id → email for "captured by". Everyone in the office can read the crew list. */
export async function crewEmails(supabase: ServerSupabase, workspaceId: string): Promise<Map<string, string>> {
  const { data } = await supabase.from("workspace_members").select("user_id, email").eq("workspace_id", workspaceId);
  return new Map((data ?? []).map((m) => [m.user_id, m.email]));
}
