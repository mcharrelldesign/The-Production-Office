import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests against the local Supabase stack (npm run setup:local first).
 * A production build is served on port 3100 with a fictional owner, so tests never touch
 * the real owner's account or data, and can run while `npm run dev` is open (Next allows
 * only one dev server per project).
 */
export const E2E_OWNER = "owner@example.test";
const PORT = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `next build && next start --port ${PORT}`,
    url: `http://localhost:${PORT}/sign-in`,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    env: {
      APP_OWNER_EMAIL: E2E_OWNER,
      NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}`,
    },
  },
});
