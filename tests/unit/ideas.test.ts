import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  describeSaveError,
  linkLabel,
  newProjectSchema,
  normalizeTags,
  normalizeUrl,
  parseCapture,
} from "@/lib/domain/ideas";
import { DISCLOSURE, IDEA_STATE, PROJECT_KIND, PROJECT_STAGE } from "@/lib/domain/vocabulary";

describe("normalizeUrl", () => {
  it("keeps full http(s) links and adds https:// to bare ones", () => {
    expect(normalizeUrl("https://example.com/a?b=1")).toBe("https://example.com/a?b=1");
    expect(normalizeUrl("example.com/advance")).toBe("https://example.com/advance");
    expect(normalizeUrl("  ")).toBeNull();
  });

  it("refuses other schemes and things that aren't addresses", () => {
    expect(normalizeUrl("javascript:alert(1)")).toBeUndefined();
    expect(normalizeUrl("mailto:someone@example.com")).toBeUndefined();
    expect(normalizeUrl("just some words")).toBeUndefined();
    expect(normalizeUrl(`https://example.com/${"a".repeat(2100)}`)).toBeUndefined();
  });
});

describe("normalizeTags", () => {
  it("lowercases, trims, drops #, and de-duplicates", () => {
    expect(normalizeTags("Touring, #ops ,touring,, Field  Notes")).toEqual(["touring", "ops", "field notes"]);
  });

  it("ignores over-long tags and caps the count", () => {
    expect(normalizeTags("x".repeat(41))).toEqual([]);
    expect(normalizeTags(Array.from({ length: 20 }, (_, i) => `t${i}`).join(","))).toHaveLength(12);
  });
});

describe("parseCapture", () => {
  it("needs some text; the link is optional", () => {
    expect(parseCapture({ text: "  a thought ", url: "" })).toEqual({
      ok: true,
      value: { text: "a thought", url: null },
    });
    expect(parseCapture({ text: "   ", url: "" })).toMatchObject({ ok: false, errors: { text: expect.any(String) } });
  });

  it("reports a bad link without losing the text", () => {
    expect(parseCapture({ text: "x", url: "javascript:void(0)" })).toMatchObject({
      ok: false,
      errors: { url: expect.any(String) },
    });
  });
});

describe("new projects", () => {
  it("need a name and a known stage and disclosure", () => {
    expect(newProjectSchema.safeParse({ title: "Tool", stage: "exploring", disclosure: "private" }).success).toBe(true);
    expect(newProjectSchema.safeParse({ title: " ", stage: "exploring", disclosure: "private" }).success).toBe(false);
    expect(newProjectSchema.safeParse({ title: "Tool", stage: "exploring", disclosure: "secret" }).success).toBe(false);
  });
});

it("labels links by host", () => {
  expect(linkLabel("https://www.example.com/x")).toBe("example.com");
});

describe("vocabulary matches the database", () => {
  const sql = readFileSync(path.join(process.cwd(), "supabase/migrations/20261210000100_advance.sql"), "utf8");
  const checkValues = (column: string) => {
    const list = sql.match(new RegExp(`check \\(${column} in \\(([^)]*)\\)\\)`))?.[1] ?? "";
    return [...list.matchAll(/'(\w+)'/g)].map((m) => m[1]).sort();
  };

  it.each([
    ["kind", PROJECT_KIND],
    ["stage", PROJECT_STAGE],
    ["disclosure", DISCLOSURE],
    ["state", IDEA_STATE],
  ])("%s", (column, vocabulary) => {
    expect(checkValues(column)).toEqual(Object.keys(vocabulary).sort());
  });
});

it("explains save failures by code, without echoing content", () => {
  expect(describeSaveError({ code: "PGRST205", message: "Could not find the table 'public.ideas'" })).toMatch(
    /missing the Advance tables/,
  );
  expect(describeSaveError({ code: "42501" })).toMatch(/refused/);
  expect(describeSaveError({ code: "XX000" })).toContain("XX000");
});
