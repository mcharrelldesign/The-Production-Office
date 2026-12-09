import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "accent" | "ghost";
export type ButtonSize = "default" | "compact";

/**
 * Design system §8: primary (white on ground) · secondary (hairline) · accent (magenta) · ghost (text + →).
 * App rule (§11): magenta means review/attention, so `accent` is reserved for review decisions.
 * The everyday call to action is `primary`.
 */
const variants: Record<ButtonVariant, string> = {
  primary: "bg-ink text-inverse hover:bg-ink/85",
  secondary: "border border-line text-ink hover:border-line-control hover:bg-hover",
  accent: "bg-attention text-ink hover:bg-attention/85",
  ghost: "text-ink-body hover:text-ink",
};

const sizes: Record<ButtonSize, string> = {
  default: "h-40 px-16",
  compact: "h-32 px-12",
};

export function buttonStyles({
  variant = "secondary",
  size = "default",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return cn(
    "inline-flex shrink-0 select-none items-center justify-center gap-8 whitespace-nowrap rounded-control",
    "font-sans text-control font-medium",
    "transition-colors duration-(--motion-fast) ease-soft",
    "disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
    variants[variant],
    variant === "ghost" ? "h-auto px-0" : sizes[size],
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Running state: disables the button, announces busy and shows the orange "live" dot. */
  loading?: boolean;
  /** Ghost buttons can carry the design system's trailing arrow. */
  arrow?: boolean;
  children: ReactNode;
}

export function Button({
  variant,
  size,
  loading = false,
  arrow = false,
  disabled,
  className,
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && (
        <span aria-hidden="true" className="animate-breathe text-live motion-reduce:animate-none">
          ●
        </span>
      )}
      {children}
      {arrow && <span aria-hidden="true">→</span>}
    </button>
  );
}
