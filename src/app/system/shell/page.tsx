import type { Metadata } from "next";
import Link from "next/link";
import { ConceptCard } from "@/components/concepts/concept-card";
import { AppShell } from "@/components/shell/app-shell";
import { OFFICE_NAV } from "@/lib/navigation";
import { Button, Kbd, Label, Meta, Notice, Status } from "@/components/ui";
import { SPECIMEN_CONCEPTS } from "../_fixtures";

export const metadata: Metadata = { title: "Shell preview" };

/**
 * Layout preview of the working shell with a Whiteboard-like composition.
 * Static specimen: navigation is inert and nothing here reads or writes data.
 */
export default function ShellPreviewPage() {
  return (
    <AppShell
      items={OFFICE_NAV}
      currentHref="/whiteboard"
      preview
      account={
        <div className="flex flex-col gap-8">
          <Status tone="neutral" variant="inline">
            Mock generation
          </Status>
          <Meta>Preview · no data</Meta>
        </div>
      }
    >
      <div className="flex flex-col gap-40 px-16 py-24 tablet:px-40 tablet:py-40">
        <div className="flex flex-col gap-24 border-b border-line pb-24 desktop:flex-row desktop:items-end desktop:justify-between">
          <div className="flex flex-col gap-8">
            <Label>Concepts</Label>
            <h1 className="text-page">The Whiteboard</h1>
            <p className="max-w-reading text-body text-ink-body">
              Concepts generated from your ideas, projects and the Rider. Decide, or let them marinate.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-12">
            <Button>From the idea bank</Button>
            <Button variant="primary">Generate concepts</Button>
          </div>
        </div>

        <Notice tone="neutral" title="Specimen layout">
          Inert preview for Slice 0 review. The real Whiteboard arrives in Slice 5.{" "}
          <Link href="/system" className="text-ink underline underline-offset-4">
            Back to the visual system
          </Link>
        </Notice>

        <div className="flex flex-wrap items-center justify-between gap-16">
          <div className="flex flex-wrap items-center gap-24">
            <Status tone="attention" variant="inline">
              1 awaiting decision
            </Status>
            <Meta>run·a19c · 08 dec 23:41 · 2 concepts · mock</Meta>
          </div>
          <div className="hidden items-center gap-8 text-meta text-ink-meta desktop:flex">
            <Kbd>J</Kbd>
            <Kbd>K</Kbd> move · <Kbd>S</Kbd>
            <Kbd>M</Kbd>
            <Kbd>X</Kbd> decide
          </div>
        </div>

        <div className="flex flex-col gap-24">
          {SPECIMEN_CONCEPTS.map((concept) => (
            <ConceptCard
              key={concept.title}
              concept={concept}
              className="max-w-content"
              decisionBar={
                concept.state === "proposed" ? (
                  <div className="flex flex-wrap items-center gap-12">
                    <Button size="compact" variant="primary">
                      Shortlist <Kbd variant="inline">S</Kbd>
                    </Button>
                    <Button size="compact">
                      Marinate <Kbd variant="inline">M</Kbd>
                    </Button>
                    <Button size="compact" variant="ghost" title="Absolutely Fucking Not">
                      Reject <Kbd variant="inline">X</Kbd>
                    </Button>
                  </div>
                ) : (
                  <Meta>Shortlisted 08 dec · “keep the spec-sheet label”</Meta>
                )
              }
            />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
