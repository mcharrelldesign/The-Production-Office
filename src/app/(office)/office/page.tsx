import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { EmptyState, Label, Meta, Skeleton } from "@/components/ui";
import { requireOwner } from "@/lib/auth/owner";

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
  const { owner } = await requireOwner();
  return (
    <div className="flex flex-col gap-40">
      <EmptyState label="Nothing to review yet" title="The Office fills up once there's work">
        This page will show what needs a decision, what&apos;s running and what&apos;s marinating, all from real
        activity. Next to arrive: the Advance, for capturing ideas and the things you&apos;ve made.
      </EmptyState>

      <dl className="grid gap-24 tablet:grid-cols-3">
        <div className="flex flex-col gap-4">
          <Label as="dt">Workspace</Label>
          <dd className="text-body text-ink">{owner.workspace.name}</dd>
        </div>
        <div className="flex flex-col gap-4">
          <Label as="dt">Time zone</Label>
          <dd>
            <Meta className="text-ink-body">{owner.workspace.timezone}</Meta>
          </dd>
        </div>
        <div className="flex flex-col gap-4">
          <Label as="dt">Signed in as</Label>
          <dd>
            <Meta className="text-ink-body">{owner.email}</Meta>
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
