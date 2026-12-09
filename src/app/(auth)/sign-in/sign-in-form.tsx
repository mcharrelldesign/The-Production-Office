"use client";

import { useActionState } from "react";
import { Button, Notice, TextField } from "@/components/ui";
import { signInAction } from "./actions";
import { initialSignInState } from "./state";

export function SignInForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signInAction, initialSignInState(next));

  if (state.step === "email") {
    return (
      <form action={action} className="flex flex-col gap-24" noValidate>
        <input type="hidden" name="next" value={state.next} />
        <TextField
          key="email"
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoFocus
          required
          defaultValue={state.email}
          error={state.error}
        />
        <Button type="submit" name="intent" value="request" variant="primary" loading={pending}>
          {pending ? "Sending" : "Send a code"}
        </Button>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-24">
      <p className="text-body text-ink-body" role="status">
        {state.notice ?? "If that address can sign in, a 6-digit code is on its way."}{" "}
        <span className="text-ink">{state.email}</span>
      </p>
      <form action={action} className="flex flex-col gap-24" noValidate>
        <input type="hidden" name="next" value={state.next} />
        <TextField
          key="code"
          label="Code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 -]*"
          maxLength={9}
          autoFocus
          required
          hint="It expires in 10 minutes."
          error={state.error}
          className="font-mono"
        />
        <div className="flex flex-wrap items-center gap-16">
          <Button type="submit" name="intent" value="verify" variant="primary" loading={pending}>
            {pending ? "Checking" : "Sign in"}
          </Button>
          <Button type="submit" name="intent" value="resend" variant="ghost" disabled={pending} formNoValidate>
            Send a new code
          </Button>
          <Button type="submit" name="intent" value="restart" variant="ghost" disabled={pending} formNoValidate>
            Use a different email
          </Button>
        </div>
      </form>
    </div>
  );
}

export function SignInProblem({ error }: { error: string }) {
  const messages: Record<string, { title: string; body: string }> = {
    "no-access": {
      title: "This account isn't part of this office",
      body: "Ask the owner to invite this address, or sign out and use the address you were invited with.",
    },
    config: {
      title: "Sign-in isn't configured",
      body: "The Supabase address, its public key or APP_OWNER_EMAIL is missing. On Vercel: Settings → Environment Variables, then redeploy. Locally: .env.local, then restart the dev server.",
    },
  };
  const message = messages[error];
  if (!message) return null;
  return (
    <Notice tone="attention" title={message.title}>
      {message.body}
    </Notice>
  );
}
