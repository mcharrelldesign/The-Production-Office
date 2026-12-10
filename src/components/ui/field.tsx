"use client";

import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";

/**
 * Inputs (§8): ground fill, hairline edge, magenta focus ring.
 * The edge uses line-control (ADJUSTED, ≥3:1), because a #2A2A2C boundary fails WCAG 1.4.11.
 */
export const controlStyles = cn(
  "w-full rounded-control border border-line-control bg-ground px-12 text-body text-ink",
  "placeholder:text-ink-meta",
  "transition-colors duration-(--motion-fast) ease-soft",
  "focus-visible:border-attention focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-attention",
  "aria-invalid:border-attention",
  "disabled:cursor-not-allowed disabled:opacity-50",
);

interface FieldFrameProps {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  optional?: boolean;
  hideLabel?: boolean;
  children: ReactNode;
  className?: string;
}

function FieldFrame({ id, label, hint, error, optional, hideLabel, children, className }: FieldFrameProps) {
  return (
    <div className={cn("flex flex-col gap-8", className)}>
      <label
        htmlFor={id}
        className={cn(
          "flex items-baseline justify-between gap-8 font-mono text-label uppercase text-ink-meta",
          hideLabel && "sr-only",
        )}
      >
        <span>{label}</span>
        {optional && <span className="normal-case tracking-normal">optional</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-meta text-ink-meta">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-meta text-attention-ink">
          {error}
        </p>
      )}
    </div>
  );
}

function describedBy(id: string, hint?: ReactNode, error?: ReactNode) {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

type SharedProps = Omit<FieldFrameProps, "id" | "children">;

export function TextField({
  label,
  hint,
  error,
  optional,
  hideLabel,
  className,
  id: idProp,
  ...input
}: SharedProps & InputHTMLAttributes<HTMLInputElement>) {
  const generated = useId();
  const id = idProp ?? generated;
  return (
    <FieldFrame {...{ id, label, hint, error, optional, hideLabel, className }}>
      <input
        id={id}
        className={cn(controlStyles, "h-40")}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        {...input}
      />
    </FieldFrame>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  optional,
  hideLabel,
  className,
  id: idProp,
  rows = 4,
  ...textarea
}: SharedProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const generated = useId();
  const id = idProp ?? generated;
  return (
    <FieldFrame {...{ id, label, hint, error, optional, hideLabel, className }}>
      <textarea
        id={id}
        rows={rows}
        className={cn(controlStyles, "resize-y py-8")}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        {...textarea}
      />
    </FieldFrame>
  );
}

/** Native select: keyboard and screen-reader behaviour for free; styled like the other controls. */
export function SelectField({
  label,
  hint,
  error,
  optional,
  hideLabel,
  className,
  id: idProp,
  children,
  ...select
}: SharedProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const generated = useId();
  const id = idProp ?? generated;
  return (
    <FieldFrame {...{ id, label, hint, error, optional, hideLabel, className }}>
      <select
        id={id}
        className={cn(controlStyles, "h-40")}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        {...select}
      >
        {children}
      </select>
    </FieldFrame>
  );
}
