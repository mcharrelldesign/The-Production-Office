"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { deleteIdea } from "./actions";

/** Deleting is permanent, so it asks first. Only archived ideas offer it. */
export function DeleteIdea({ id, preview }: { id: string; preview: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" size="compact" aria-label={`Delete “${preview}”`} onClick={() => setOpen(true)}>
        Delete
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Delete this idea?"
        description="It's removed for everyone in the office, with its tags. This can't be undone."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Keep it
            </Button>
            <form action={deleteIdea} onSubmit={() => setOpen(false)}>
              <input type="hidden" name="ideaId" value={id} />
              <Button type="submit" variant="primary">
                Delete for good
              </Button>
            </form>
          </>
        }
      >
        <p className="whitespace-pre-wrap break-words text-body text-ink">{preview}</p>
      </Dialog>
    </>
  );
}
