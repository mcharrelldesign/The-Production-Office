import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { Button, Card, Meta, Skeleton, Status } from "@/components/ui";
import { requireMember } from "@/lib/auth/access";
import { getRiderEntry } from "@/lib/db/rider";
import { crewEmails } from "@/lib/db/ideas";
import { RIDER_KIND, RIDER_STATUS } from "@/lib/domain/vocabulary";
import { restoreRiderVersion } from "../actions";

export const metadata: Metadata = { title: "Rider history" };

export default function RiderEntryPage({ params }: PageProps<"/rider/[id]">) {
  return (
    <div className="flex flex-col gap-40 px-16 py-24 tablet:px-40 tablet:py-40">
      <Suspense fallback={<Skeleton className="h-96 w-full max-w-content" />}>
        <History params={params} />
      </Suspense>
    </div>
  );
}

async function History({ params }: { params: PageProps<"/rider/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { member, supabase } = await requireMember();
  const [entry, crew] = await Promise.all([
    getRiderEntry(supabase, member.workspace.id, id),
    crewEmails(supabase, member.workspace.id),
  ]);
  if (!entry) notFound();
  const isOwner = member.role === "owner";
  const date = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: member.workspace.timezone,
  });

  return (
    <>
      <PageHeader
        descriptor={`Rider · ${RIDER_KIND[entry.kind]}`}
        title={entry.title}
        intro={
          <>
            Every saved version, newest first. Versions never change once saved.{" "}
            <Link href="/rider" className="underline underline-offset-4">
              Back to the Rider
            </Link>
          </>
        }
      />
      <ol className="flex max-w-content flex-col gap-16">
        {entry.versions.map((version, index) => (
          <Card as="li" key={version.id} className="flex flex-col gap-12 p-16 tablet:p-24">
            <div className="flex flex-wrap items-center justify-between gap-12">
              <h2 className="text-body font-medium text-ink">
                Version {version.number}
                {index === 0 && <Meta> · current</Meta>}
              </h2>
              <Status tone={RIDER_STATUS[version.status].tone} variant="inline">
                {RIDER_STATUS[version.status].label}
              </Status>
            </div>
            <Meta>
              {version.createdBy === member.userId ? "You" : (crew.get(version.createdBy ?? "") ?? "Former member")} ·{" "}
              {date.format(new Date(version.createdAt))}
              {version.note && ` · ${version.note}`}
            </Meta>
            <p className="max-w-reading whitespace-pre-wrap break-words text-body text-ink-body">{version.body}</p>
            {isOwner && index > 0 && (
              <form action={restoreRiderVersion} className="border-t border-line pt-12">
                <input type="hidden" name="entryId" value={entry.id} />
                <input type="hidden" name="versionId" value={version.id} />
                <Button type="submit" variant="ghost" size="compact" aria-label={`Restore version ${version.number}`}>
                  Restore this version
                </Button>
              </form>
            )}
          </Card>
        ))}
      </ol>
    </>
  );
}
