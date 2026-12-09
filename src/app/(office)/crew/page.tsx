import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { Button, Card, Label, Meta, Skeleton, Status } from "@/components/ui";
import { requireMember } from "@/lib/auth/access";
import { env } from "@/lib/config/env";
import { removeMember, withdrawInvitation } from "./actions";
import { InviteForm } from "./invite-form";

export const metadata: Metadata = { title: "The Crew" };

export default function CrewPage() {
  return (
    <div className="flex flex-col gap-40 px-16 py-24 tablet:px-40 tablet:py-40">
      <PageHeader
        descriptor="Members"
        title="The Crew"
        intro="Everyone here can see and edit everything in this office, including imported documents. Invite only people you'd trust with confidential material."
      />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Crew />
      </Suspense>
    </div>
  );
}

async function Crew() {
  const { member, supabase } = await requireMember();
  const isOwner = member.role === "owner";
  const formatDate = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: member.workspace.timezone,
  });

  const [members, invitations] = await Promise.all([
    supabase
      .from("workspace_members")
      .select("user_id, email, role, created_at")
      .eq("workspace_id", member.workspace.id)
      .order("created_at"),
    isOwner
      ? supabase
          .from("workspace_invitations")
          .select("id, email, created_at")
          .eq("workspace_id", member.workspace.id)
          .is("accepted_at", null)
          .order("created_at")
      : Promise.resolve({ data: [] as { id: string; email: string; created_at: string }[] }),
  ]);

  const crew = members.data ?? [];
  const pending = invitations.data ?? [];

  return (
    <div className="flex max-w-content flex-col gap-40">
      {isOwner && (
        <section aria-labelledby="invite-heading" className="flex flex-col gap-16">
          <div className="flex flex-col gap-8">
            <h2 id="invite-heading" className="text-title font-medium">
              Invite someone
            </h2>
            <p className="max-w-reading text-body text-ink-body">
              They don&apos;t get an email from us. Send them the link yourself:{" "}
              <Meta className="text-ink">{env().NEXT_PUBLIC_SITE_URL}</Meta>. They sign in with the address you invite,
              and get a code by email.
            </p>
          </div>
          <InviteForm />
        </section>
      )}

      <section aria-labelledby="crew-heading" className="flex flex-col gap-16">
        <h2 id="crew-heading" className="text-title font-medium">
          In the office <Meta>· {crew.length}</Meta>
        </h2>
        <Card as="ul" className="divide-y divide-line">
          {crew.map((person) => (
            <li key={person.user_id} className="flex flex-wrap items-center justify-between gap-16 px-16 py-12">
              <div className="flex min-w-0 flex-col gap-4">
                <span className="truncate text-body text-ink">
                  {person.email}
                  {person.user_id === member.userId && <Meta> · you</Meta>}
                </span>
                <Meta>Joined {formatDate.format(new Date(person.created_at))}</Meta>
              </div>
              <div className="flex items-center gap-16">
                <Status tone={person.role === "owner" ? "live" : "neutral"} variant="inline">
                  {person.role === "owner" ? "Owner" : "Editor"}
                </Status>
                {isOwner && person.role === "editor" && (
                  <form action={removeMember}>
                    <input type="hidden" name="userId" value={person.user_id} />
                    <Button type="submit" variant="ghost" aria-label={`Remove ${person.email}`}>
                      Remove
                    </Button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </Card>
      </section>

      {isOwner && pending.length > 0 && (
        <section aria-labelledby="pending-heading" className="flex flex-col gap-16">
          <h2 id="pending-heading" className="text-title font-medium">
            Invited, not signed in yet <Meta>· {pending.length}</Meta>
          </h2>
          <Card as="ul" className="divide-y divide-line">
            {pending.map((invite) => (
              <li key={invite.id} className="flex flex-wrap items-center justify-between gap-16 px-16 py-12">
                <div className="flex min-w-0 flex-col gap-4">
                  <span className="truncate text-body text-ink">{invite.email}</span>
                  <Meta>Invited {formatDate.format(new Date(invite.created_at))}</Meta>
                </div>
                <form action={withdrawInvitation}>
                  <input type="hidden" name="invitationId" value={invite.id} />
                  <Button type="submit" variant="ghost" aria-label={`Withdraw the invitation for ${invite.email}`}>
                    Withdraw
                  </Button>
                </form>
              </li>
            ))}
          </Card>
        </section>
      )}

      {!isOwner && (
        <div className="flex flex-col gap-4">
          <Label>Your access</Label>
          <p className="max-w-reading text-body text-ink-body">
            You&apos;re an editor. Only the owner can invite or remove people.
          </p>
        </div>
      )}
    </div>
  );
}
