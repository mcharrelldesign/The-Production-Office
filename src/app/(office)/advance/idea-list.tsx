import type { ReactNode } from "react";
import { EmptyState, Notice } from "@/components/ui";
import type { Member } from "@/lib/auth/access";
import { crewEmails, listIdeas, listProjects } from "@/lib/db/ideas";
import { describeSaveError } from "@/lib/domain/ideas";
import type { IdeaState } from "@/lib/domain/vocabulary";
import type { ServerSupabase } from "@/lib/supabase/server";
import { IdeaCard } from "./idea-card";

/** Ideas in one state, newest first. Shared by the Advance (inbox, archive) and the Back Burner. */
export async function IdeaList({
  member,
  supabase,
  state,
  query,
  heading,
  empty,
}: {
  member: Member;
  supabase: ServerSupabase;
  state: IdeaState;
  query?: string;
  heading: string;
  empty: { title: string; body: ReactNode };
}) {
  const workspaceId = member.workspace.id;
  const [{ ideas, failed }, projects, crew] = await Promise.all([
    listIdeas(supabase, workspaceId, { state, query }),
    listProjects(supabase, workspaceId),
    crewEmails(supabase, workspaceId),
  ]);

  const formatDate = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: member.workspace.timezone,
  });

  if (failed) {
    return (
      <Notice tone="attention" title="Couldn't load ideas">
        {describeSaveError(failed).replace("Couldn't save that", "The database didn't answer")}
      </Notice>
    );
  }

  return (
    <section aria-label={heading} className="flex max-w-content flex-col gap-16">
      {ideas.length === 0 ? (
        query ? (
          <EmptyState title="Nothing matches that">Try fewer or different words.</EmptyState>
        ) : (
          <EmptyState title={empty.title}>{empty.body}</EmptyState>
        )
      ) : (
        <ul className="flex flex-col gap-16">
          {ideas.map((idea) => (
            <IdeaCard
              key={idea.id}
              idea={idea}
              projects={projects}
              capturedBy={
                idea.createdBy === member.userId ? "You" : (crew.get(idea.createdBy ?? "") ?? "Former member")
              }
              capturedOn={formatDate.format(new Date(idea.createdAt))}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
