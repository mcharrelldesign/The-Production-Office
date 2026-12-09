/**
 * WCAG 2.x contrast utilities. Shared by the /system contrast table (live computed styles)
 * and the token contrast test suite (parsed from tokens.css), so both check the same rules.
 */

export type RGBA = { r: number; g: number; b: number; a: number };

export function parseColor(input: string): RGBA {
  const value = input.trim().toLowerCase();
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/);
  if (hex) {
    let h = hex[1];
    if (h.length === 3)
      h = h
        .split("")
        .map((c) => c + c)
        .join("");
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
    };
  }
  const fn = value.match(/^rgba?\((.+)\)$/);
  if (fn) {
    // Accepts "255, 255, 255, 0.7", "255 255 255 / 0.7" and percentage alpha.
    const parts = fn[1].split(/[\s,/]+/).filter(Boolean);
    const [r, g, b] = parts.slice(0, 3).map(Number);
    const rawAlpha = parts[3];
    const a = rawAlpha === undefined ? 1 : rawAlpha.endsWith("%") ? parseFloat(rawAlpha) / 100 : Number(rawAlpha);
    if ([r, g, b, a].some((n) => Number.isNaN(n))) throw new Error(`Unparseable colour: ${input}`);
    return { r, g, b, a };
  }
  throw new Error(`Unsupported colour format: ${input}`);
}

/** Composite a (possibly translucent) colour over an opaque background. */
export function composite(fg: RGBA, bg: RGBA): RGBA {
  return {
    r: fg.a * fg.r + (1 - fg.a) * bg.r,
    g: fg.a * fg.g + (1 - fg.a) * bg.g,
    b: fg.a * fg.b + (1 - fg.a) * bg.b,
    a: 1,
  };
}

function channel(v: number) {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance({ r, g, b }: RGBA) {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: RGBA, b: RGBA) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * The interface's contrast contract. Each background lists the grounds it can sit on;
 * translucent tokens are composited over them first. `hover` is checked over `surface`,
 * the lightest combination in the app.
 */
export type ContrastCheck = {
  fg: string;
  bg: string;
  /** Opaque colour under a translucent bg. */
  under?: string;
  min: 4.5 | 3;
  use: string;
};

const grounds: Array<{ bg: string; under?: string }> = [
  { bg: "ground" },
  { bg: "surface" },
  { bg: "hover", under: "surface" },
];

const text = (fg: string, use: string): ContrastCheck[] => grounds.map((g) => ({ fg, ...g, min: 4.5 as const, use }));
const nonText = (fg: string, use: string): ContrastCheck[] => grounds.map((g) => ({ fg, ...g, min: 3 as const, use }));

export const CONTRAST_CONTRACT: ContrastCheck[] = [
  ...text("ink", "Headings, primary UI type"),
  ...text("ink-body", "Body copy"),
  ...text("ink-meta", "Mono labels, metadata, placeholders"),
  ...text("attention-ink", "Needs-attention text, errors"),
  ...text("live", "Live / running text"),
  { fg: "inverse", bg: "ink", min: 4.5, use: "Primary button label" },
  { fg: "ink", bg: "attention", min: 4.5, use: "Accent button label" },
  ...nonText("line-control", "Input and control edges"),
  ...nonText("attention", "Input focus ring"),
  ...nonText("focus", "Keyboard focus ring"),
];

export function evaluate(check: ContrastCheck, resolve: (token: string) => RGBA) {
  let bg = resolve(check.bg);
  if (bg.a < 1) {
    if (!check.under) throw new Error(`Translucent background ${check.bg} needs an 'under' colour`);
    bg = composite(bg, resolve(check.under));
  }
  const fg = composite(resolve(check.fg), bg);
  const ratio = contrastRatio(fg, bg);
  return { ratio, pass: ratio >= check.min };
}
