"use client";

import { useActionState } from "react";
import { Button, TextField } from "@/components/ui";
import { inviteMember } from "./actions";
import { initialInviteState } from "./state";

export function InviteForm() {
  const [state, action, pending] = useActionState(inviteMember, initialInviteState);
  return (
    <form action={action} className="flex flex-col gap-16" noValidate>
      <div className="flex flex-col gap-16 tablet:flex-row tablet:items-start">
        <div className="flex-1">
          <TextField
            key={state.notice ?? "invite"}
            label="Email"
            name="email"
            type="email"
            autoComplete="off"
            inputMode="email"
            required
            defaultValue={state.email}
            error={state.error}
          />
        </div>
        <Button type="submit" variant="primary" loading={pending} className="tablet:mt-24">
          {pending ? "Inviting" : "Invite"}
        </Button>
      </div>
      {state.notice && (
        <p role="status" className="text-body text-ink-body">
          {state.notice}
        </p>
      )}
    </form>
  );
}
