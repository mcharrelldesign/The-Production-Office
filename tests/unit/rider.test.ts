import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { fieldErrors, riderEntrySchema } from "@/lib/domain/rider";
import { PROVISIONAL_RIDER } from "@/lib/domain/rider-seed";
import { RIDER_KIND, RIDER_STATUS } from "@/lib/domain/vocabulary";

const valid = { title: "Voice", kind: "voice", body: "Dry.", status: "provisional", note: "" };

describe("Rider entries", () => {
  it("accept a complete entry and turn an empty note into null", () => {
    const parsed = riderEntrySchema.parse({ ...valid, title: "  Voice  " });
    expect(parsed).toEqual({ title: "Voice", kind: "voice", body: "Dry.", status: "provisional", note: null });
  });

  it("name each missing or unknown field", () => {
    const result = riderEntrySchema.safeParse({ title: " ", kind: "vibes", body: "", status: "final", note: "" });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(Object.keys(fieldErrors(result.error)).sort()).toEqual(["body", "kind", "status", "title"]);
  });
});

describe("the provisional Rider", () => {
  const brief = readFileSync(path.join(process.cwd(), "Docs/production-office-claude-code-brief.md"), "utf8");

  it("uses known sections and unique titles", () => {
    for (const entry of PROVISIONAL_RIDER)
      expect(riderEntrySchema.safeParse({ ...entry, status: "provisional", note: "" }).success).toBe(true);
    expect(new Set(PROVISIONAL_RIDER.map((e) => e.title.toLowerCase())).size).toBe(PROVISIONAL_RIDER.length);
  });

  it("comes from the brief, not invention: its key lines appear there", () => {
    for (const line of [
      "Make useful shit. Make funny shit. Make it all look exceptionally good.",
      "Do not use hotel showers as a recurring example.",
      "Start with Instagram and LinkedIn.",
    ]) {
      expect(brief).toContain(line);
      expect(PROVISIONAL_RIDER.some((e) => e.body.includes(line))).toBe(true);
    }
  });
});

describe("Rider vocabulary matches the database", () => {
  const sql = readFileSync(path.join(process.cwd(), "supabase/migrations/20261210000200_rider.sql"), "utf8");
  const values = (column: string) =>
    [...(sql.match(new RegExp(`check \\(${column} in \\(([^)]*)\\)\\)`))?.[1] ?? "").matchAll(/'(\w+)'/g)]
      .map((m) => m[1])
      .sort();

  it("kind", () => expect(values("kind")).toEqual(Object.keys(RIDER_KIND).sort()));
  it("status", () => expect(values("status")).toEqual(Object.keys(RIDER_STATUS).sort()));
});
