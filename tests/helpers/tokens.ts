import { readFileSync } from "node:fs";
import path from "node:path";
import { parseColor, type RGBA } from "@/lib/a11y/contrast";

export const TOKENS_PATH = path.join(process.cwd(), "src/styles/tokens.css");

/** Every custom property declared in tokens.css (later declarations win, as in CSS, ignoring media queries). */
export function readTokenDeclarations(css = readFileSync(TOKENS_PATH, "utf8")) {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const withoutMedia = withoutComments.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  const decls = new Map<string, string>();
  for (const match of withoutMedia.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    decls.set(match[1], match[2].trim());
  }
  return decls;
}

/** Resolve a semantic colour token (e.g. "ink-meta") to RGBA by following var() references. */
export function tokenResolver(decls = readTokenDeclarations()) {
  const resolveValue = (value: string, depth = 0): string => {
    if (depth > 10) throw new Error(`var() cycle at ${value}`);
    const ref = value.match(/^var\((--[\w-]+)\)$/);
    if (!ref) return value;
    const next = decls.get(ref[1]);
    if (!next) throw new Error(`Undefined token ${ref[1]}`);
    return resolveValue(next, depth + 1);
  };
  return (token: string): RGBA => {
    const raw = decls.get(`--color-${token}`);
    if (!raw) throw new Error(`No colour token --color-${token}`);
    return parseColor(resolveValue(raw));
  };
}
