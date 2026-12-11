import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { Button, Card, EmptyState, Meta, Notice, Skeleton, Status } from "@/components/ui";
import { requireMember } from "@/lib/auth/access";
import { describeLoadProblem } from "@/lib/db/errors";
import { listRiderEntries, type RiderEntry } from "@/lib/db/rider";
import { RIDER_KIND, RIDER_STATUS } from "@/lib/domain/vocabulary";
import { approveRiderEntry, seedProvisionalRider, setRiderEntryArchived } from "./actions";
import { EntryDialog } from "./entry-dialog";

export const metadata: Metadata = { title: "The Rider" };

export default function RiderPage() {
  return (
    <div className="flex flex-col gap-40 px-16 py-24 tablet:px-40 tablet:py-40">
      <PageHeader
        descriptor="Brand knowledge"
        title="The Rider"
        intro="The brand's standing instructions: direction, voice, series and boundaries. Concept generation on the Whiteboard works from the current version of each entry. Only the owner can change it."
      />
      <Suspense fallback={<Skeleton className="h-96 w-full max-w-content" />}>
        <Rider />
      </Suspense>
    </div>
  );
}

async function Rider() {
  const { member, supabase } = await requireMember();
  const isOwner = member.role === "owner";
  const { entries, failed } = await listRiderEntries(supabase, member.workspace.id);
  const formatDate = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: member.workspace.timezone,
  });

  if (failed) {
    return (
      <Notice tone="attention" title="Couldn't load the Rider">
        {describeLoadProblem(failed)}
      </Notice>
    );
  }

  const active = entries.filter((e) => !e.archivedAt);
  const archived = entries.filter((e) => e.archivedAt);
  const provisional = active.filter((e) => e.current?.status === "provisional").length;

  if (entries.length === 0) {
    return isOwner ? (
      <EmptyState
        label="Empty"
        title="Start the Rider"
        className="max-w-content"
        action={
          <div className="flex flex-wrap items-center gap-12">
            <form action={seedProvisionalRider}>
              <Button type="submit" variant="primary">
                Start from the provisional direction
              </Button>
            </form>
            <EntryDialog triggerLabel="Write an entry" triggerVariant="secondary" />
          </div>
        }
      >
        The provisional direction is the editorial brief&apos;s six sections: direction, brand architecture, series,
        voice, boundaries and channels. Each is marked provisional until you approve it. Replace them with the Brand
        Bible whenever it&apos;s ready.
      </EmptyState>
    ) : (
      <EmptyState title="The Rider is empty" className="max-w-content">
        The owner hasn&apos;t set it up yet.
      </EmptyState>
    );
  }

  return (
    <div className="flex max-w-content flex-col gap-40">
      <div className="flex flex-wrap items-center justify-between gap-16">
        <Meta>
          {active.length} {active.length === 1 ? "entry" : "entries"}
          {provisional > 0 && ` · ${provisional} provisional`}
        </Meta>
        {isOwner && <EntryDialog triggerLabel="Add an entry" triggerVariant="secondary" />}
      </div>

      {provisional > 0 && (
        <Notice tone="neutral" title="Some entries are provisional">
          They&apos;re working drafts, not signed-off brand positions.
          {isOwner && " Approve each one once it says what you mean."}
        </Notice>
      )}

      <ul className="flex flex-col gap-16">
        {active.map((entry) => (
          <EntryCard key={entry.id} entry={entry} isOwner={isOwner} date={formatDate} />
        ))}
      </ul>

      {archived.length > 0 && (
        <section aria-labelledby="archived-heading" className="flex flex-col gap-16">
          <h2 id="archived-heading" className="text-title font-medium">
            Archived <Meta>· {archived.length}</Meta>
          </h2>
          <p className="max-w-reading text-body text-ink-body">Not used for generation. Their history is kept.</p>
          <Card as="ul" className="divide-y divide-line">
            {archived.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-16 px-16 py-12">
                <Link href={`/rider/${entry.id}`} className="text-body text-ink-body underline underline-offset-4">
                  {entry.title}
                </Link>
                {isOwner && (
                  <form action={setRiderEntryArchived}>
                    <input type="hidden" name="entryId" value={entry.id} />
                    <input type="hidden" name="archive" value="false" />
                    <Button type="submit" variant="ghost" size="compact" aria-label={`Restore ${entry.title}`}>
                      Restore
                    </Button>
                  </form>
                )}
              </li>
            ))}
          </Card>
        </section>
      )}
    </div>
  );
}

function EntryCard({ entry, isOwner, date }: { entry: RiderEntry; isOwner: boolean; date: Intl.DateTimeFormat }) {
  const version = entry.current;
  const headingId = `rider-${entry.id}`;
  return (
    <Card as="li" aria-labelledby={headingId} className="flex flex-col gap-16 p-16 tablet:p-24">
      <div className="flex flex-wrap items-start justify-between gap-12">
        <div className="flex flex-col gap-4">
          {RIDER_KIND[entry.kind] !== entry.title && <Meta>{RIDER_KIND[entry.kind]}</Meta>}
          <h2 id={headingId} className="text-title font-medium">
            {entry.title}
          </h2>
        </div>
        {version && (
          <Status tone={RIDER_STATUS[version.status].tone} variant="inline">
            {RIDER_STATUS[version.status].label}
          </Status>
        )}
      </div>

      {version ? (
        <p className="max-w-reading whitespace-pre-wrap break-words text-body text-ink-body">{version.body}</p>
      ) : (
        <p className="text-body text-ink-meta">No text yet.</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-12 border-t border-line pt-12">
        {version ? (
          <Link
            href={`/rider/${entry.id}`}
            className="font-mono text-meta text-ink-meta underline decoration-line-control underline-offset-4 hover:text-ink"
            aria-label={`History of ${entry.title}: version ${version.number}`}
          >
            Version {version.number} · {date.format(new Date(version.createdAt))}
          </Link>
        ) : (
          <span />
        )}
        {isOwner && (
          <div className="flex flex-wrap items-center gap-8">
            <EntryDialog
              triggerLabel="Edit"
              ariaLabel={`Edit ${entry.title}`}
              entry={{
                id: entry.id,
                title: entry.title,
                kind: entry.kind,
                body: version?.body ?? "",
                status: version?.status ?? "provisional",
              }}
            />
            {version?.status === "provisional" && (
              <form action={approveRiderEntry}>
                <input type="hidden" name="entryId" value={entry.id} />
                <input type="hidden" name="versionId" value={version.id} />
                <Button type="submit" variant="ghost" size="compact" aria-label={`Approve ${entry.title}`}>
                  Approve
                </Button>
              </form>
            )}
            <form action={setRiderEntryArchived}>
              <input type="hidden" name="entryId" value={entry.id} />
              <input type="hidden" name="archive" value="true" />
              <Button type="submit" variant="ghost" size="compact" aria-label={`Archive ${entry.title}`}>
                Archive
              </Button>
            </form>
          </div>
        )}
      </div>
    </Card>
  );
}
