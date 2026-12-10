"use client";

import { useActionState, useRef, type KeyboardEvent } from "react";
import { Button, Kbd, TextAreaField, TextField } from "@/components/ui";
import { captureIdea } from "./actions";
import { initialCaptureState } from "./state";

/** Quick capture (brief §03): type a half-formed thought, save. No required sorting. */
export function CaptureForm() {
  const [state, action, pending] = useActionState(captureIdea, initialCaptureState);
  const form = useRef<HTMLFormElement>(null);

  // ⌘/Ctrl + Enter saves from the text box.
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      form.current?.requestSubmit();
    }
  };

  return (
    <form ref={form} action={action} className="flex max-w-content flex-col gap-16" noValidate>
      <TextAreaField
        key={`text-${state.notice ?? "draft"}`}
        label="What's the thought?"
        name="text"
        rows={3}
        required
        defaultValue={state.text}
        error={state.errors?.text}
        hint="Half-formed is fine. Sort it out later."
        onKeyDown={onKeyDown}
      />
      <TextField
        key={`url-${state.notice ?? "draft"}`}
        label="Link"
        name="url"
        type="url"
        inputMode="url"
        autoComplete="off"
        optional
        defaultValue={state.url}
        error={state.errors?.url}
      />
      <div className="flex flex-wrap items-center gap-16">
        <Button type="submit" variant="primary" loading={pending}>
          {pending ? "Capturing" : "Capture"}
        </Button>
        <span className="hidden items-center gap-4 text-meta text-ink-meta desktop:inline-flex">
          <Kbd>⌘</Kbd>
          <Kbd>Enter</Kbd>
        </span>
        {state.errors?.form && (
          <p role="alert" className="text-body text-attention-ink">
            {state.errors.form}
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
