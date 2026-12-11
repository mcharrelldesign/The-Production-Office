import Link from "next/link";
import { Button, buttonStyles, Card, Meta, Tag } from "@/components/ui";
import type { IdeaRow, ProjectSummary } from "@/lib/db/ideas";
import { linkLabel } from "@/lib/domain/ideas";
import { DISCLOSURE, PROJECT_STAGE } from "@/lib/domain/vocabulary";
import { moveIdea } from "./actions";
import { DeleteIdea } from "./delete-idea";
import { IdeaEditor } from "./idea-editor";

/**
 * One capture. Its text is untrusted: rendered as plain text, links open with
 * noopener/noreferrer and are labelled by host so the destination is visible.
 */
export function IdeaCard({
  idea,
  projects,
  capturedBy,
  capturedOn,
}: {
  idea: IdeaRow;
  projects: ProjectSummary[];
  capturedBy: string;
  capturedOn: string;
}) {
  const preview = idea.text.length > 60 ? `${idea.text.slice(0, 60)}…` : idea.text;
  return (
    <Card as="li" className="flex flex-col gap-16 p-16 tablet:p-24">
      <p className="max-w-reading whitespace-pre-wrap break-words text-body text-ink">{idea.text}</p>

      {(idea.url || idea.project || idea.tags.length > 0) && (
        <div className="flex flex-wrap items-center gap-8">
          {idea.url && (
            <a
              href={idea.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="font-mono text-meta text-ink-body underline decoration-line-control underline-offset-4 hover:text-ink"
            >
              {linkLabel(idea.url)} <span aria-hidden="true">↗</span>
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
          {idea.project && (
            <Tag>
              <span className="sr-only">Project: </span>
              {idea.project.title} · {PROJECT_STAGE[idea.project.stage]} · {DISCLOSURE[idea.project.disclosure].label}
            </Tag>
          )}
          {idea.tags.map((tag) => (
            <Tag key={tag}>#{tag}</Tag>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-12 border-t border-line pt-12">
        <Meta>
          {capturedBy} · {capturedOn}
        </Meta>
        <div className="flex flex-wrap items-center gap-8">
          {idea.state !== "archived" && (
            <Link
              href={`/whiteboard?idea=${idea.id}`}
              className={buttonStyles({ variant: "ghost", size: "compact" })}
              aria-label={`Generate concepts from “${preview}”`}
            >
              Concepts
            </Link>
          )}
          {idea.state !== "archived" && <IdeaEditor idea={idea} projects={projects} label={`Edit “${preview}”`} />}
          {idea.state === "inbox" && <MoveButton id={idea.id} to="marinating" label="Marinate" preview={preview} />}
          {idea.state !== "inbox" && <MoveButton id={idea.id} to="inbox" label="Back to inbox" preview={preview} />}
          {idea.state !== "archived" && <MoveButton id={idea.id} to="archived" label="Archive" preview={preview} />}
          {idea.state === "archived" && <DeleteIdea id={idea.id} preview={preview} />}
        </div>
      </div>
    </Card>
  );
}

function MoveButton({ id, to, label, preview }: { id: string; to: string; label: string; preview: string }) {
  return (
    <form action={moveIdea}>
      <input type="hidden" name="ideaId" value={id} />
      <input type="hidden" name="state" value={to} />
      <Button type="submit" variant="ghost" size="compact" aria-label={`${label}: “${preview}”`}>
        {label}
      </Button>
    </form>
  );
}
