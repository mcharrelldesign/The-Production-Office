"use client";

import { useActionState, useId, useState } from "react";
import { Button, Dialog, SelectField, TextAreaField, TextField } from "@/components/ui";
import { RIDER_KIND, RIDER_STATUS, type RiderKind, type RiderStatus } from "@/lib/domain/vocabulary";
import { createRiderEntry, updateRiderEntry } from "./actions";
import { initialRiderFormState } from "./state";

type Existing = { id: string; title: string; kind: RiderKind; body: string; status: RiderStatus };

/** Add a Rider entry, or edit one. Saving changed text always adds a new version. */
export function EntryDialog({
  entry,
  triggerLabel,
  triggerVariant = "ghost",
  ariaLabel,
}: {
  entry?: Existing;
  triggerLabel: string;
  triggerVariant?: "primary" | "secondary" | "ghost";
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(entry ? updateRiderEntry : createRiderEntry, initialRiderFormState);
  const formId = useId();

  // Close once a save lands (adjusting state during render, not in an effect).
  const [handledSave, setHandledSave] = useState(state.saved);
  if (state.saved !== handledSave) {
    setHandledSave(state.saved);
    setOpen(false);
  }

  return (
    <>
      <Button
        variant={triggerVariant}
        size={triggerVariant === "ghost" ? "compact" : "default"}
        aria-label={ariaLabel}
        onClick={() => setOpen(true)}
      >
        {triggerLabel}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={entry ? `Edit “${entry.title}”` : "Add a Rider entry"}
        description={entry ? "Changing the text saves a new version. Earlier versions stay in the history." : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form={formId} variant="primary" loading={pending}>
              {pending ? "Saving" : "Save"}
            </Button>
          </>
        }
      >
        {open && (
          <form id={formId} action={action} className="flex flex-col gap-16" noValidate>
            {entry && <input type="hidden" name="entryId" value={entry.id} />}
            <TextField
              label="Title"
              name="title"
              required
              autoComplete="off"
              defaultValue={state.values?.title ?? entry?.title}
              error={state.errors?.title}
            />
            <SelectField
              label="Section"
              name="kind"
              defaultValue={state.values?.kind ?? entry?.kind ?? "other"}
              error={state.errors?.kind}
            >
              {Object.entries(RIDER_KIND).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </SelectField>
            <TextAreaField
              label="Guidance"
              name="body"
              rows={10}
              required
              defaultValue={state.values?.body ?? entry?.body}
              error={state.errors?.body}
              hint="Plain text. Write it the way you'd brief a sharp new collaborator."
            />
            <SelectField
              label="Status"
              name="status"
              defaultValue={state.values?.status ?? entry?.status ?? "provisional"}
              error={state.errors?.status}
              hint="Approved means you've signed off on it as the brand's position."
            >
              {Object.entries(RIDER_STATUS).map(([key, value]) => (
                <option key={key} value={key}>
                  {value.label}
                </option>
              ))}
            </SelectField>
            <TextField
              label="What changed"
              name="note"
              optional
              autoComplete="off"
              defaultValue={state.values?.note}
              error={state.errors?.note}
              hint="A short note for the history."
            />
            {state.errors?.form && (
              <p role="alert" className="text-body text-attention-ink">
                {state.errors.form}
              </p>
            )}
          </form>
        )}
      </Dialog>
    </>
  );
}
