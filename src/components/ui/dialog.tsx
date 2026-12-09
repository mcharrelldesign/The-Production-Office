"use client";

import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Modal dialog on the native <dialog> element: focus containment, Escape to close and
 * inert background come from the platform. Crossfades in and is instant under reduced motion.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog || typeof dialog.showModal !== "function") return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Next.js keeps routes mounted in a hidden <Activity>. Close on hide so a dialog never reappears open.
  useLayoutEffect(() => {
    const dialog = ref.current;
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className={cn(
        "m-auto w-[calc(100%-2rem)] max-w-dialog rounded-card border border-line bg-surface p-24 text-ink-body",
        "backdrop:bg-scrim",
        "opacity-100 transition-opacity duration-(--motion-base) ease-soft starting:open:opacity-0",
      )}
    >
      <div className="flex flex-col gap-16">
        <h2 id={titleId} className="text-title font-medium">
          {title}
        </h2>
        {description && (
          <p id={descriptionId} className="text-body text-ink-body">
            {description}
          </p>
        )}
        {children}
        {footer && <div className="flex flex-wrap justify-end gap-12 pt-8">{footer}</div>}
      </div>
    </dialog>
  );
}
