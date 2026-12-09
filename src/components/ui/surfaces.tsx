import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Card (§8): #161617 surface, #2A2A2C hairline, 10px radius. Avoid nesting cards in cards. */
export function Card({
  as: Tag = "div",
  interactive = false,
  className,
  children,
  ...rest
}: {
  as?: ElementType;
  /** Adds the hover edge used for clickable cards and selectable rows. */
  interactive?: boolean;
  className?: string;
  children: ReactNode;
  [key: string]: unknown;
}) {
  return (
    <Tag
      className={cn(
        "rounded-card border border-line bg-surface",
        interactive && "transition-colors duration-(--motion-fast) ease-soft hover:border-line-control",
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * Keyboard hint. `boxed` stands alone; `inline` sits inside a button and takes the button's ink.
 */
export function Kbd({
  children,
  variant = "boxed",
  className,
}: {
  children: ReactNode;
  variant?: "boxed" | "inline";
  className?: string;
}) {
  return (
    <kbd
      className={cn(
        "inline-flex items-center justify-center font-mono text-meta",
        variant === "boxed" ? "h-24 min-w-24 rounded-control border border-line px-4 text-ink-meta" : "text-current",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

/** Loading placeholder. Breathes gently; static under reduced motion. Hidden from assistive tech. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("block animate-breathe rounded-control bg-hover motion-reduce:animate-none", className)}
    />
  );
}
