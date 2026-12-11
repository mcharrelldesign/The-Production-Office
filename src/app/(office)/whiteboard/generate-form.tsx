"use client";

import { useActionState } from "react";
import { Button, SelectField, TextField } from "@/components/ui";
import { generateAction } from "./actions";

/** Generate concepts from one idea, or a fresh batch from the Rider and the idea bank. */
export function GenerateForm({
  ideas,
  initialKey,
  focusIdeaId,
}: {
  ideas: { id: string; label: string }[];
  initialKey: string;
  focusIdeaId?: string;
}) {
  const [state, action, pending] = useActionState(generateAction, { nextKey: initialKey });
  return (
    <form action={action} className="flex max-w-content flex-col gap-16" noValidate>
      <input type="hidden" name="key" value={state.nextKey} />
      <div className="grid gap-16 tablet:grid-cols-[1fr_auto]">
        <SelectField
          label="Work from"
          name="idea"
          defaultValue={state.values?.idea ?? focusIdeaId ?? ""}
          hint="A fresh batch uses the Rider and recent ideas. Ideas filed under private projects stay out."
        >
          <option value="">A fresh batch from the Rider and the idea bank</option>
          {ideas.map((idea) => (
            <option key={idea.id} value={idea.id}>
              {idea.label}
            </option>
          ))}
        </SelectField>
        <SelectField label="How many" name="count" defaultValue={state.values?.count ?? "4"}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </SelectField>
      </div>
      <TextField
        label="Anything specific?"
        name="instruction"
        optional
        autoComplete="off"
        maxLength={500}
        defaultValue={state.values?.instruction}
        hint="For this batch only, e.g. “less LinkedIn, more documentary”."
      />
      <div className="flex flex-wrap items-center gap-16">
        <Button type="submit" variant="primary" loading={pending}>
          {pending ? "Generating" : "Generate concepts"}
        </Button>
        {state.error && (
          <p role="alert" className="text-body text-attention-ink">
            {state.error}
          </p>
        )}
        {state.notice && (
          <p role="status" className="text-body text-ink-body">
            {state.notice}
          </p>
        )}
      </div>
    </form>
  );
}
