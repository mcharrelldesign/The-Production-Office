import { cn } from "@/lib/cn";

/**
 * The application's title: the ONE place the display face (Druk Text Wide Heavy slot)
 * appears (design system §11). This is a typographic stand-in until approved title
 * artwork exists; when it does, swap the contents for the outlined SVG.
 */
export function AppTitle({ size = "sm", className }: { size?: "sm" | "lg"; className?: string }) {
  return (
    <span
      className={cn(
        "block font-title uppercase text-ink",
        size === "sm" ? "text-display-sm" : "text-display-lg",
        className,
      )}
    >
      The Production{" "}
      <span className="whitespace-nowrap">
        Office<sup className="align-super text-[0.4em]">™</sup>
      </span>
    </span>
  );
}
