import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Guards for the rules that keep the container quiet. They scan source rather than
 * rendered output, so they fail fast and point at the offending file.
 */

const SRC = path.join(process.cwd(), "src");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const files = walk(SRC).filter((f) => /\.(tsx?|css)$/.test(f));
const rel = (f: string) => path.relative(process.cwd(), f);
/** Source with comments removed: documentation may name the rules these tests enforce. */
const read = (f: string) =>
  readFileSync(f, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`])\/\/.*$/gm, "$1");

describe("design discipline", () => {
  it("uses no arbitrary pixel or colour values in class names (use tokens)", () => {
    const offenders = files
      .filter((f) => f.endsWith(".tsx"))
      .flatMap((f) =>
        [...read(f).matchAll(/[\w:-]+-\[(?:#|rgb|hsl|oklch|\d+(?:\.\d+)?px)[^\]]*\]/g)].map(
          (m) => `${rel(f)}: ${m[0]}`,
        ),
      );
    expect(offenders).toEqual([]);
  });

  it("declares raw colours only in tokens.css (plus the browser theme colour)", () => {
    const allowed = new Set(["src/styles/tokens.css", "src/app/layout.tsx", "src/app/system/page.tsx"]);
    const offenders = files
      .filter((f) => !allowed.has(rel(f)))
      .flatMap((f) => [...read(f).matchAll(/#[0-9a-fA-F]{6}\b|rgba?\(/g)].map((m) => `${rel(f)}: ${m[0]}`));
    expect(offenders).toEqual([]);
  });

  it("uses the display face only in the app title (design system §11: Druk appears once)", () => {
    const offenders = files
      .filter((f) => f.endsWith(".tsx") && !f.endsWith(path.join("shell", "app-title.tsx")))
      .filter((f) => /\bfont-title\b|text-display-(sm|lg)/.test(read(f)))
      .map(rel);
    expect(offenders).toEqual([]);
  });

  it("never references the unlicensed Trial/Demo font files", () => {
    const offenders = files.filter((f) => /Brand Assets\/Fonts|Trial\.otf|Demo-[\w ]+\.otf/.test(read(f))).map(rel);
    expect(offenders).toEqual([]);
  });

  it("keeps unlicensed fonts out of git", () => {
    expect(readFileSync(path.join(process.cwd(), ".gitignore"), "utf8")).toContain("/Brand Assets/Fonts/");
  });
});
