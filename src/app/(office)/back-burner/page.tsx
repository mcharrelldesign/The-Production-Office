import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui";
import { requireMember } from "@/lib/auth/access";
import { IdeaList } from "../advance/idea-list";
import { ConceptList } from "../whiteboard/concept-list";

export const metadata: Metadata = { title: "The Back Burner" };

export default function BackBurnerPage() {
  return (
    <div className="flex flex-col gap-40 px-16 py-24 tablet:px-40 tablet:py-40">
      <PageHeader
        descriptor="Marinating"
        title="The Back Burner"
        intro="Ideas and concepts set aside for later. Not rejected, just not now."
      />
      <Suspense fallback={<Skeleton className="h-96 w-full max-w-content" />}>
        <Marinating />
      </Suspense>
    </div>
  );
}

async function Marinating() {
  const { member, supabase } = await requireMember();
  return (
    <div className="flex flex-col gap-40">
      <section aria-labelledby="bb-concepts" className="flex flex-col gap-16">
        <h2 id="bb-concepts" className="text-title font-medium">
          Concepts
        </h2>
        <ConceptList
          supabase={supabase}
          workspaceId={member.workspace.id}
          state="marinating"
          label="Marinating concepts"
          empty={{
            title: "No concepts marinating",
            body: "On the Whiteboard, choose Marinate on a concept to park it here.",
          }}
        />
      </section>
      <section aria-labelledby="bb-ideas" className="flex flex-col gap-16">
        <h2 id="bb-ideas" className="text-title font-medium">
          Ideas
        </h2>
        <IdeaList
          member={member}
          supabase={supabase}
          state="marinating"
          heading="Marinating ideas"
          empty={{
            title: "Nothing marinating",
            body: "In the Advance, choose Marinate on an idea to park it here.",
          }}
        />
      </section>
    </div>
  );
}
