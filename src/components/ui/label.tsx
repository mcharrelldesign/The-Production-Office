import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Mono label: the brand's native UI texture (§11, "mono labels everywhere").
 * Use for section labels, metadata captions and series names. Not a form <label>;
 * fields render their own.
 */
export function Label({
  as: Tag = "span",
  className,
  children,
  ...rest
}: {
  as?: ElementType;
  className?: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <Tag className={cn("font-mono text-label uppercase text-ink-meta", className)} {...rest}>
      {children}
    </Tag>
  );
}

/** Mono metadata: timestamps, IDs, paths. Lowercase-friendly. */
export function Meta({
  as: Tag = "span",
  className,
  children,
}: {
  as?: ElementType;
  className?: string;
  children: ReactNode;
}) {
  return <Tag className={cn("font-mono text-meta text-ink-meta", className)}>{children}</Tag>;
}
