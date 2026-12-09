#!/usr/bin/env node
/**
 * One-command local setup:  npm run setup:local -- you@example.com
 *   (the address is optional once APP_OWNER_EMAIL is set in .env.local)
 *
 *  1. Checks a Docker runtime is available (OrbStack recommended).
 *  2. Starts the local Supabase stack (first run pulls images, which takes a few minutes).
 *  3. Writes the local Supabase URL and publishable key into .env.local.
 *  4. Creates the owner account for APP_OWNER_EMAIL. Sign-ups are disabled, so this is
 *     the only way an account comes into existence.
 *
 * Idempotent. Never prints keys. The service-role key is read from the CLI and used in
 * memory only; it is never written to disk.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const ENV_FILE = ".env.local";
const say = (msg) => console.log(`· ${msg}`);
const fail = (msg) => {
  console.error(`\n✕ ${msg}\n`);
  process.exit(1);
};

// 1 · Docker
if (spawnSync("docker", ["info"], { stdio: "ignore" }).status !== 0) {
  fail(
    "No Docker runtime is running. Install OrbStack (brew install --cask orbstack), open it once, then rerun npm run setup:local.",
  );
}

// 2 · Supabase
say("Starting local Supabase (first run downloads images, which takes a few minutes)…");
const start = spawnSync("npx", ["supabase", "start"], { stdio: ["ignore", "ignore", "inherit"] });
if (start.status !== 0) fail("supabase start failed. See the output above.");

const status = JSON.parse(
  execFileSync("npx", ["supabase", "status", "-o", "json"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }),
);
const pick = (...keys) => keys.map((k) => status[k]).find(Boolean);
const apiUrl = pick("API_URL");
const publishableKey = pick("PUBLISHABLE_KEY", "ANON_KEY");
const serviceKey = pick("SECRET_KEY", "SERVICE_ROLE_KEY");
if (!apiUrl || !publishableKey || !serviceKey)
  fail("Couldn't read the local Supabase URL and keys from supabase status.");

// 3 · .env.local
if (!existsSync(ENV_FILE)) {
  copyFileSync(".env.example", ENV_FILE);
  say(`Created ${ENV_FILE} from .env.example`);
}
let envText = readFileSync(ENV_FILE, "utf8");
const setVar = (name, value) => {
  const line = `${name}=${value}`;
  envText = new RegExp(`^${name}=.*$`, "m").test(envText)
    ? envText.replace(new RegExp(`^${name}=.*$`, "m"), line)
    : `${envText.trimEnd()}\n${line}\n`;
};
setVar("NEXT_PUBLIC_SUPABASE_URL", apiUrl);
setVar("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", publishableKey);
const emailArg = process.argv[2]?.trim();
if (emailArg) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailArg)) fail(`"${emailArg}" doesn't look like an email address.`);
  setVar("APP_OWNER_EMAIL", emailArg.toLowerCase());
}
writeFileSync(ENV_FILE, envText);
say(`Wrote the local Supabase URL and publishable key to ${ENV_FILE}`);

// 4 · Owner
const ownerEmail = envText.match(/^APP_OWNER_EMAIL=([^\s#]*)/m)?.[1]?.trim();
if (!ownerEmail) fail("Tell me who the owner is: npm run setup:local -- you@example.com");

const admin = createClient(apiUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const { error } = await admin.auth.admin.createUser({ email: ownerEmail, email_confirm: true });
if (error && !/already|exists|registered/i.test(error.message))
  fail(`Couldn't create the owner account: ${error.message}`);
say(error ? "Owner account already exists" : "Created the owner account");

const mail = status.INBUCKET_URL ?? status.MAILPIT_URL ?? "http://127.0.0.1:54324";
console.log(`\n✓ Ready. Run npm run dev, open http://localhost:3000, and find sign-in codes at ${mail}\n`);
