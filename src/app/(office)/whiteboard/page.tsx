import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { Card, Meta, Notice, Skeleton, Status } from "@/components/ui";
import { requireMember } from "@/lib/auth/access";
import { env } from "@/lib/config/env";
import { cn } from "@/lib/cn";
import { countConcepts, ideaChoices, recentRuns } from "@/lib/db/concepts";
import { ConceptList } from "./concept-list";
import { GenerateForm } from "./generate-form";

export const metadata: Metadata = { title: "The Whiteboard" };

const VIEWS = {
  proposed: { label: "Awaiting decision", empty: "Nothing awaiting a decision", body: "Generate a batch above." },
  shortlisted: {
    label: "Shortlisted",
    empty: "Nothing shortlisted yet",
    body: "Shortlist the concepts worth developing.",
  },
  rejected: {
    label: "Rejected",
    empty: "Nothing rejected",
    body: "Rejected concepts stay here with your reasons, so you can reconsider them.",
  },
} as const;
type View = keyof typeof VIEWS;

export default function WhiteboardPage({ searchParams }: PageProps<"/whiteboard">) {
  return (
    <div className="flex flex-col gap-40 px-16 py-24 tablet:px-40 tablet:py-40">
      <PageHeader
        descriptor="Concepts"
        title="The Whiteboard"
        intro="Generate editorial concepts from an idea or the whole idea bank, guided by the Rider. Then shortlist, marinate or reject them. Nothing here is published."
      />
      <Suspense fallback={<Skeleton className="h-96 w-full max-w-content" />}>
        <Whiteboard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function tokens(usage: { inputTokens?: number; outputTokens?: number }) {
  return ((usage.inputTokens ?? 0) + (usage.outputTokens ?? 0)).toLocaleString("en-US");
}

async function Whiteboard({ searchParams }: { searchParams: PageProps<"/whiteboard">["searchParams"] }) {
  const params = await searchParams;
  const view: View = params.view === "shortlisted" || params.view === "rejected" ? params.view : "proposed";
  const focus = typeof params.idea === "string" ? params.idea : undefined;
  const { member, supabase } = await requireMember();
  const workspaceId = member.workspace.id;
  const [ideas, counts, runs] = await Promise.all([
    ideaChoices(supabase, workspaceId),
    countConcepts(supabase, workspaceId),
    recentRuns(supabase, workspaceId),
  ]);
  const mock = env().AI_PROVIDER === "mock";
  const date = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: member.workspace.timezone,
  });

  return (
    <div className="flex flex-col gap-40">
      <section aria-labelledby="generate-heading" className="flex flex-col gap-16">
        <h2 id="generate-heading" className="text-title font-medium">
          Generate
        </h2>
        {mock && (
          <Notice tone="neutral" title="Stand-in generator">
            Concepts are labelled Mock: placeholders arranged from your inputs so the flow can be tried. They
            aren&apos;t real ideas. The OpenAI connection comes next.
          </Notice>
        )}
        <GenerateForm
          ideas={ideas}
          initialKey={crypto.randomUUID()}
          focusIdeaId={ideas.some((i) => i.id === focus) ? focus : undefined}
        />
      </section>

      <section aria-labelledby="concepts-heading" className="flex flex-col gap-24">
        <h2 id="concepts-heading" className="sr-only">
          Concepts
        </h2>
        <nav aria-label="Concept views" className="flex flex-wrap items-center gap-24">
          {(Object.keys(VIEWS) as View[]).map((key) => (
            <Link
              key={key}
              href={key === "proposed" ? "/whiteboard" : `/whiteboard?view=${key}`}
              aria-current={view === key ? "page" : undefined}
              className={cn(
                "border-b-2 pb-4 text-body",
                view === key ? "border-ink text-ink" : "border-transparent text-ink-meta hover:text-ink",
              )}
            >
              {VIEWS[key].label} <Meta>· {counts[key]}</Meta>
            </Link>
          ))}
          <Link
            href="/back-burner"
            className="border-b-2 border-transparent pb-4 text-body text-ink-meta hover:text-ink"
          >
            Marinating <Meta>· {counts.marinating}</Meta>
          </Link>
        </nav>
        <ConceptList
          supabase={supabase}
          workspaceId={workspaceId}
          state={view}
          label={VIEWS[view].label}
          empty={{ title: VIEWS[view].empty, body: VIEWS[view].body }}
        />
      </section>

      {runs.length > 0 && (
        <section aria-labelledby="runs-heading" className="flex max-w-content flex-col gap-16">
          <h2 id="runs-heading" className="text-title font-medium">
            Recent runs
          </h2>
          <Card as="ul" className="divide-y divide-line">
            {runs.map((run) => (
              <li key={run.id} className="flex flex-wrap items-center justify-between gap-12 px-16 py-12">
                <div className="flex min-w-0 flex-col gap-4">
                  <Meta>
                    {date.format(new Date(run.createdAt))} · {run.provider === "mock" ? "Mock" : `OpenAI ${run.model}`}{" "}
                    · {run.concepts} {run.concepts === 1 ? "concept" : "concepts"}
                    {run.provider !== "mock" &&
                      run.usage?.inputTokens !== undefined &&
                      ` · ${tokens(run.usage)} tokens`}
                    {run.usage?.costUsd !== undefined && ` · about US$${run.usage.costUsd.toFixed(3)}`}
                  </Meta>
                  {run.error && <p className="text-body text-ink-body">{run.error}</p>}
                </div>
                <Status
                  tone={run.state === "failed" ? "attention" : run.state === "running" ? "live" : "neutral"}
                  variant="inline"
                >
                  {run.state === "failed" ? "Failed" : run.state === "running" ? "Running" : "Done"}
                </Status>
              </li>
            ))}
          </Card>
        </section>
      )}
    </div>
  );
}
