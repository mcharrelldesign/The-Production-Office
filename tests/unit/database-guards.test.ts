import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Static guards on the database layer. They run without a database, so a missing RLS
 * statement or a re-enabled sign-up fails in seconds rather than in production.
 */

const root = process.cwd();
const migrationsDir = path.join(root, "supabase/migrations");
const migrations = readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => ({ file: f, sql: readFileSync(path.join(migrationsDir, f), "utf8") }));
const allSql = migrations.map((m) => m.sql).join("\n");
const config = readFileSync(path.join(root, "supabase/config.jsonc"), "utf8");

describe("migrations", () => {
  it("are named <14-digit timestamp>_<snake_case>.sql", () => {
    for (const { file } of migrations) expect(file).toMatch(/^\d{14}_[a-z0-9_]+\.sql$/);
  });

  it("enable row level security on every public table they create", () => {
    const tables = [...allSql.matchAll(/create table (?:if not exists )?public\.(\w+)/gi)].map((m) => m[1]);
    expect(tables.length).toBeGreaterThan(0);
    for (const table of tables) {
      expect(allSql, `public.${table} needs RLS`).toMatch(
        new RegExp(`alter table public\\.${table} enable row level security`, "i"),
      );
    }
  });

  it("never grant anything to anon", () => {
    expect(allSql).not.toMatch(/grant [^;]* to anon\b/i);
  });

  it("pin search_path on every function", () => {
    const functions = allSql.split(/create (?:or replace )?function/i).slice(1);
    for (const body of functions) {
      const header = body.slice(0, body.indexOf("$$"));
      expect(header, `function ${body.slice(0, 60)}`).toMatch(/set search_path = ''/);
    }
  });
});

describe("auth configuration", () => {
  const setting = (key: string) => config.match(new RegExp(`"${key}":\\s*([^,\\n]+)`))?.[1]?.trim();

  it("only allows sign-ups behind the invitation guard", () => {
    expect(setting("enable_anonymous_sign_ins")).toBe("false");
    if (setting("enable_signup") === "true") {
      const hook = config.match(/"before_user_created":\s*\{[^}]*\}/)?.[0] ?? "";
      expect(hook, "sign-ups need the before_user_created hook").toMatch(/"enabled":\s*true/);
      expect(hook).toContain("pg-functions://postgres/public/hook_before_user_created");
      expect(allSql).toMatch(/create function public\.hook_before_user_created/);
    }
  });

  it("issues short-lived 6-digit email codes with a code-only template", () => {
    expect(setting("otp_length")).toBe("6");
    expect(Number(setting("otp_expiry"))).toBeLessThanOrEqual(900);
    const template = readFileSync(path.join(root, "supabase/templates/sign-in-code.html"), "utf8");
    expect(template).toContain("{{ .Token }}");
    expect(template).not.toMatch(/ConfirmationURL|href=/);
  });
});
