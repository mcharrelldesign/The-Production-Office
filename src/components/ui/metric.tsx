import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Metric chip (§8): number first, mono caption.
 * App deviation: the design system sets these numerals in Druk, but §11 says Druk appears
 * once in the tool (the title), so numerals use the sans face here.
 * `emphasis` marks the one number that matters in a view (§11: white). Everything else sits back at body.
 * Only ever render real recorded values. No placeholder numbers.
 */
export function Metric({
  value,
  caption,
  emphasis = false,
  className,
}: {
  value: ReactNode;
  caption: ReactNode;
  emphasis?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-8", className)}>
      <span className={cn("font-sans text-page font-medium tabular-nums", emphasis ? "text-ink" : "text-ink-body")}>
        {value}
      </span>
      <span className="font-mono text-label uppercase text-ink-meta">{caption}</span>
    </div>
  );
}
