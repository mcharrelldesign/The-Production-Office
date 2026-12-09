import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Tags (§8): mono, hairline border. Square-ish (4px), not pills. */
export function Tag({
  children,
  onRemove,
  removeLabel,
  className,
}: {
  children: ReactNode;
  /** When set, renders a remove control. Provide removeLabel for screen readers. */
  onRemove?: () => void;
  removeLabel?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-24 items-center gap-4 rounded-control border border-line px-8 font-mono text-meta text-ink-body",
        className,
      )}
    >
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel ?? "Remove tag"}
          className="-mr-4 inline-flex h-16 w-16 items-center justify-center rounded-control text-ink-meta hover:text-ink"
        >
          <span aria-hidden="true">×</span>
        </button>
      )}
    </span>
  );
}
