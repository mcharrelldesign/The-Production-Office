import { cn } from "@/lib/cn";

/**
 * The application's title, stacked one word per line like the SO MUCH! STUDIOS lockup.
 * The ONE place the display face (Druk Text Wide Heavy slot) appears (design system §11).
 * Until Druk Text Wide is licensed for web, the face is Archivo at its widest and heaviest
 * (src/styles/fonts.ts). When approved title artwork exists, swap this for the outlined SVG.
 */
export function AppTitle({ size = "sm", className }: { size?: "sm" | "lg"; className?: string }) {
  return (
    <span
      className={cn(
        "flex flex-col font-title uppercase text-ink",
        size === "sm" ? "text-display-sm" : "text-display-md tablet:text-display-lg",
        className,
      )}
    >
      <span>The</span>
      <span>Production</span>
      <span className="whitespace-nowrap">
        Office<sup className="align-super text-[0.4em]">™</sup>
      </span>
    </span>
  );
}
