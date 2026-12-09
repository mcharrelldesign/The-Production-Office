"use client";

import { useState } from "react";
import { Button, Dialog, Tag, TextAreaField } from "@/components/ui";

export function RemovableTagDemo() {
  const [visible, setVisible] = useState(true);
  if (!visible) {
    return (
      <Button size="compact" variant="ghost" onClick={() => setVisible(true)}>
        Restore tag
      </Button>
    );
  }
  return (
    <Tag onRemove={() => setVisible(false)} removeLabel="Remove tag: field-notes">
      field-notes
    </Tag>
  );
}

export function LoadingButtonDemo() {
  const [loading, setLoading] = useState(false);
  return (
    <Button
      variant="primary"
      loading={loading}
      onClick={() => {
        setLoading(true);
        setTimeout(() => setLoading(false), 2400);
      }}
    >
      {loading ? "Generating" : "Generate concepts"}
    </Button>
  );
}

export function DialogDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open dialog</Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Reject this concept?"
        description="Rejection is feedback, not deletion. The concept and your note stay on record."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => setOpen(false)}>
              Reject
            </Button>
          </>
        }
      >
        <TextAreaField label="Why" optional rows={3} placeholder="Been done. Too LinkedIn. Not true." />
      </Dialog>
    </>
  );
}
