import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui";
import { requireMember } from "@/lib/auth/access";
import { IdeaList } from "../advance/idea-list";

export const metadata: Metadata = { title: "The Back Burner" };

export default function BackBurnerPage() {
  return (
    <div className="flex flex-col gap-40 px-16 py-24 tablet:px-40 tablet:py-40">
      <PageHeader
        descriptor="Marinating"
        title="The Back Burner"
        intro="Ideas set aside for later. Not rejected, just not now. Marinating concepts will join them once the Whiteboard exists."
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
  );
}
