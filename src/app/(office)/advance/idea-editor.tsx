"use client";

import { useActionState, useId, useState } from "react";
import { Button, Dialog, SelectField, TextAreaField, TextField } from "@/components/ui";
import type { IdeaRow, ProjectSummary } from "@/lib/db/ideas";
import { DISCLOSURE, PROJECT_STAGE } from "@/lib/domain/vocabulary";
import { updateIdea } from "./actions";
import { initialEditState } from "./state";

/** Edit a capture: text, link, tags and which project it belongs to (or start one). */
export function IdeaEditor({ idea, projects, label }: { idea: IdeaRow; projects: ProjectSummary[]; label: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(updateIdea, initialEditState);
  const [project, setProject] = useState(idea.project?.id ?? "");
  const formId = useId();

  // Close once a save lands (adjusting state during render, not in an effect).
  const [handledSave, setHandledSave] = useState(state.saved);
  if (state.saved !== handledSave) {
    setHandledSave(state.saved);
    setOpen(false);
  }

  // An idea can belong to a project that's since been archived: keep it selectable.
  const options =
    idea.project && !projects.some((p) => p.id === idea.project?.id) ? [idea.project, ...projects] : projects;

  return (
    <>
      <Button
        variant="ghost"
        size="compact"
        aria-label={label}
        onClick={() => {
          setProject(idea.project?.id ?? "");
          setOpen(true);
        }}
      >
        Edit
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Edit idea"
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
            <input type="hidden" name="ideaId" value={idea.id} />
            <TextAreaField
              label="Idea"
              name="text"
              rows={5}
              required
              defaultValue={state.values?.text ?? idea.text}
              error={state.errors?.text}
            />
            <TextField
              label="Link"
              name="url"
              type="url"
              inputMode="url"
              autoComplete="off"
              optional
              defaultValue={state.values?.url ?? idea.url ?? ""}
              error={state.errors?.url}
            />
            <TextField
              label="Tags"
              name="tags"
              autoComplete="off"
              optional
              defaultValue={state.values?.tags ?? idea.tags.join(", ")}
              hint="Separate with commas."
            />
            <SelectField
              label="Project"
              name="project"
              value={project}
              onChange={(event) => setProject(event.target.value)}
              hint="Something you've made or are exploring. Optional."
            >
              <option value="">No project</option>
              {options.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
              <option value="new">New project…</option>
            </SelectField>
            {project === "new" && <NewProjectFields error={state.errors?.projectTitle} />}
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

function NewProjectFields({ error }: { error?: string }) {
  const [disclosure, setDisclosure] = useState<keyof typeof DISCLOSURE>("private");
  return (
    <fieldset className="flex flex-col gap-16 border-l-2 border-line-control pl-16">
      <legend className="sr-only">New project</legend>
      <TextField label="Project name" name="projectTitle" required autoComplete="off" error={error} />
      <SelectField label="Stage" name="projectStage" defaultValue="exploring">
        {Object.entries(PROJECT_STAGE).map(([key, stageLabel]) => (
          <option key={key} value={key}>
            {stageLabel}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Disclosure"
        name="projectDisclosure"
        value={disclosure}
        onChange={(event) => setDisclosure(event.target.value as keyof typeof DISCLOSURE)}
        hint={DISCLOSURE[disclosure].hint}
      >
        {Object.entries(DISCLOSURE).map(([key, value]) => (
          <option key={key} value={key}>
            {value.label}
          </option>
        ))}
      </SelectField>
    </fieldset>
  );
}
