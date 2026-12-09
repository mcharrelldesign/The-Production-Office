import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Status (§8): orange = live/running · magenta = needs attention/in review · hairline = neutral.
 * Colour is never the only signal: every status carries a text label and a glyph
 * (● filled for live/attention, ○ open for neutral).
 */
export type StatusTone = "live" | "attention" | "neutral";

const boxed: Record<StatusTone, string> = {
  live: "border-live/50 bg-live/8 text-live",
  attention: "border-attention/50 bg-attention/8 text-attention-ink",
  neutral: "border-line text-ink-body",
};

const inline: Record<StatusTone, string> = {
  live: "text-live",
  attention: "text-attention-ink",
  neutral: "text-ink-meta",
};

export function Status({
  tone,
  children,
  variant = "boxed",
  className,
}: {
  tone: StatusTone;
  children: ReactNode;
  /** boxed: hairline chip. inline: glyph + text, for dense lists. */
  variant?: "boxed" | "inline";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-8 font-mono text-label uppercase",
        variant === "boxed" && "h-24 rounded-control border px-8",
        variant === "boxed" ? boxed[tone] : inline[tone],
        className,
      )}
    >
      <span aria-hidden="true">{tone === "neutral" ? "○" : "●"}</span>
      {children}
    </span>
  );
}
