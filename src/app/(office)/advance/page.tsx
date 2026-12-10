import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { Button, Meta, Skeleton, TextField } from "@/components/ui";
import { requireMember } from "@/lib/auth/access";
import { countIdeas } from "@/lib/db/ideas";
import { cn } from "@/lib/cn";
import { CaptureForm } from "./capture-form";
import { IdeaList } from "./idea-list";

export const metadata: Metadata = { title: "The Advance" };

export default function AdvancePage({ searchParams }: PageProps<"/advance">) {
  return (
    <div className="flex flex-col gap-40 px-16 py-24 tablet:px-40 tablet:py-40">
      <PageHeader
        descriptor="Inbox"
        title="The Advance"
        intro="Capture ideas, observations, notes and links as they turn up. Everyone in the office sees what's here."
      />
      <section aria-labelledby="capture-heading" className="flex flex-col gap-16">
        <h2 id="capture-heading" className="sr-only">
          Capture
        </h2>
        <CaptureForm />
      </section>
      <Suspense fallback={<IdeasSkeleton />}>
        <Ideas searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Ideas({ searchParams }: { searchParams: PageProps<"/advance">["searchParams"] }) {
  const params = await searchParams;
  const view = params.view === "archived" ? "archived" : "inbox";
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 200) : "";
  const { member, supabase } = await requireMember();
  const counts = await countIdeas(supabase, member.workspace.id);

  const tabs = [
    { view: "inbox", label: "Inbox", count: counts.inbox, href: "/advance" },
    { view: "archived", label: "Archived", count: counts.archived, href: "/advance?view=archived" },
  ] as const;

  return (
    <div className="flex flex-col gap-24">
      <div className="flex max-w-content flex-col gap-16 tablet:flex-row tablet:items-end tablet:justify-between">
        <nav aria-label="Advance views" className="flex items-center gap-24">
          {tabs.map((tab) => (
            <Link
              key={tab.view}
              href={tab.href}
              aria-current={view === tab.view ? "page" : undefined}
              className={cn(
                "border-b-2 pb-4 text-body",
                view === tab.view ? "border-ink text-ink" : "border-transparent text-ink-meta hover:text-ink",
              )}
            >
              {tab.label} <Meta>· {tab.count}</Meta>
            </Link>
          ))}
          <Link
            href="/back-burner"
            className="border-b-2 border-transparent pb-4 text-body text-ink-meta hover:text-ink"
          >
            Marinating <Meta>· {counts.marinating}</Meta>
          </Link>
        </nav>
        <form action="/advance" role="search" className="flex items-end gap-8">
          {view === "archived" && <input type="hidden" name="view" value="archived" />}
          <TextField
            label="Search ideas"
            hideLabel
            name="q"
            type="search"
            placeholder="Search"
            defaultValue={query}
            autoComplete="off"
          />
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>
      </div>
      {query && (
        <p className="text-body text-ink-body">
          Results for <span className="text-ink">“{query}”</span>.{" "}
          <Link href={view === "archived" ? "/advance?view=archived" : "/advance"} className="underline">
            Clear search
          </Link>
        </p>
      )}
      <IdeaList
        member={member}
        supabase={supabase}
        state={view}
        query={query || undefined}
        heading={view === "archived" ? "Archived ideas" : "Inbox"}
        empty={
          view === "archived"
            ? { title: "Nothing archived", body: "Ideas you archive land here. Delete them from here if you need to." }
            : {
                title: "The inbox is clear",
                body: "Capture something above. A sentence is enough; tags and projects can come later.",
              }
        }
      />
    </div>
  );
}

function IdeasSkeleton() {
  return (
    <div className="flex max-w-content flex-col gap-16" aria-busy="true" aria-label="Loading ideas">
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-96 w-full" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
