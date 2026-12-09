import { Archivo, Chivo, Chivo_Mono } from "next/font/google";

/**
 * THE ONLY PLACE TYPEFACES ARE CONFIGURED.
 *
 * Intended faces (design system §4), not yet licensed for web use:
 *   title → Druk Text Wide Heavy (Commercial Type). The app title only, never anywhere else.
 *   sans  → Vulf Sans (OH no Type Co.). All interface type.
 *   mono  → Vulf Mono (OH no Type Co.). Labels, dates, paths, statuses.
 *
 * Current: the design system's documented open-licence fallbacks, self-hosted at build
 * time by next/font (no runtime requests to Google).
 *
 * Do not import anything from "Brand Assets/Fonts". Those are Trial and Demo cuts that
 * don't cover an application. They are git-ignored.
 *
 * To switch to licensed fonts: put the web files in src/fonts/licensed/ and replace each
 * call below with next/font/local. Keep each `variable` name the same. Nothing else changes.
 */

// Archivo's variable width axis, set fully expanded and at its heaviest weight in tokens.css
// (--font-title--font-variation-settings), stands in for Druk Text Wide Heavy.
const title = Archivo({
  weight: "variable",
  axes: ["wdth"],
  subsets: ["latin"],
  variable: "--font-face-title",
  fallback: ["Chivo", "system-ui", "sans-serif"],
  display: "swap",
});

const sans = Chivo({
  weight: ["400", "500"],
  subsets: ["latin"],
  variable: "--font-face-sans",
  fallback: ["system-ui", "sans-serif"],
  display: "swap",
});

const mono = Chivo_Mono({
  weight: ["400"],
  subsets: ["latin"],
  variable: "--font-face-mono",
  fallback: ["ui-monospace", "monospace"],
  display: "swap",
});

/** Apply to <html>. Exposes --font-face-title / -sans / -mono to tokens.css. */
export const fontVariables = [title.variable, sans.variable, mono.variable].join(" ");
