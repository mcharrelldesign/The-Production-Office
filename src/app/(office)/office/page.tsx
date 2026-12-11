import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shell/page-header";
import Link from "next/link";
import { Label, Meta, Metric, Skeleton } from "@/components/ui";
import { requireMember } from "@/lib/auth/access";
import { countConcepts } from "@/lib/db/concepts";
import { countIdeas } from "@/lib/db/ideas";

export const metadata: Metadata = { title: "The Office" };

export default function OfficePage() {
  return (
    <div className="flex flex-col gap-40 px-16 py-24 tablet:px-40 tablet:py-40">
      <PageHeader descriptor="Overview" title="The Office" />
      <Suspense fallback={<OverviewSkeleton />}>
        <Overview />
      </Suspense>
    </div>
  );
}

async function Overview() {
  const { member, supabase } = await requireMember();
  const [counts, concepts] = await Promise.all([
    countIdeas(supabase, member.workspace.id),
    countConcepts(supabase, member.workspace.id),
  ]);
  return (
    <div className="flex flex-col gap-40">
      <section aria-labelledby="ideas-heading" className="flex flex-col gap-24">
        <h2 id="ideas-heading" className="text-title font-medium">
          The work
        </h2>
        <div className="flex flex-wrap gap-40">
          <Link href="/whiteboard" className="rounded-control hover:opacity-80">
            <Metric value={concepts.proposed} caption="Concepts awaiting a decision" emphasis={concepts.proposed > 0} />
          </Link>
          <Link href="/whiteboard?view=shortlisted" className="rounded-control hover:opacity-80">
            <Metric value={concepts.shortlisted} caption="Shortlisted" />
          </Link>
          <Link href="/advance" className="rounded-control hover:opacity-80">
            <Metric value={counts.inbox} caption="In the Advance" emphasis={counts.inbox > 0} />
          </Link>
          <Link href="/back-burner" className="rounded-control hover:opacity-80">
            <Metric value={counts.marinating} caption="On the Back Burner" />
          </Link>
        </div>
        <p className="max-w-reading text-body text-ink-body">
          Drafting, review and what&apos;s running will show here once drafts exist.
        </p>
      </section>

      <dl className="grid gap-24 tablet:grid-cols-3">
        <div className="flex flex-col gap-4">
          <Label as="dt">Workspace</Label>
          <dd className="text-body text-ink">{member.workspace.name}</dd>
        </div>
        <div className="flex flex-col gap-4">
          <Label as="dt">Time zone</Label>
          <dd>
            <Meta className="text-ink-body">{member.workspace.timezone}</Meta>
          </dd>
        </div>
        <div className="flex flex-col gap-4">
          <Label as="dt">Signed in as</Label>
          <dd className="flex flex-col gap-4">
            <Meta className="text-ink-body">{member.email}</Meta>
            <Meta>{member.role === "owner" ? "Owner" : "Editor"}</Meta>
          </dd>
        </div>
      </dl>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-16" aria-busy="true" aria-label="Loading the overview">
      <Skeleton className="h-96 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
