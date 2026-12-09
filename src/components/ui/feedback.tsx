import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Notice: inline state messages. Errors use the attention tone. The design system has
 * no separate error colour, and an error is the clearest case of "needs attention".
 *
 *   attention: something failed or needs a decision (announced as an alert)
 *   live:      something is running
 *   neutral:   context, mock mode, provisional content
 */
export function Notice({
  tone = "neutral",
  title,
  children,
  actions,
  className,
}: {
  tone?: "attention" | "live" | "neutral";
  title: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  const edge = { attention: "border-attention", live: "border-live", neutral: "border-line-control" }[tone];
  const titleInk = { attention: "text-attention-ink", live: "text-live", neutral: "text-ink" }[tone];
  return (
    <div
      role={tone === "attention" ? "alert" : "status"}
      className={cn("flex flex-col gap-8 border-l-2 py-4 pl-16", edge, className)}
    >
      <p className={cn("text-body font-medium", titleInk)}>{title}</p>
      {children && <div className="max-w-reading text-body text-ink-body">{children}</div>}
      {actions && <div className="flex flex-wrap items-center gap-12 pt-4">{actions}</div>}
    </div>
  );
}

/**
 * Empty state: says what this place is for and what to do next. No illustrations.
 */
export function EmptyState({
  label,
  title,
  children,
  action,
  className,
}: {
  label?: ReactNode;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-start gap-16 rounded-card border border-line p-40", className)}>
      {label && <span className="font-mono text-label uppercase text-ink-meta">{label}</span>}
      <h3 className="text-title font-medium">{title}</h3>
      {children && <div className="max-w-reading text-body text-ink-body">{children}</div>}
      {action}
    </div>
  );
}
