import { expect, type Page } from "@playwright/test";
import { inboxIds, waitForCode } from "./local-supabase";

/** Request a code for `email`, read it from the local inbox, and enter it. */
export async function signIn(page: Page, email: string) {
  const seen = await inboxIds(email);
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send a code" }).click();
  await expect(page.getByLabel("Code")).toBeVisible();
  await page.getByLabel("Code").fill(await waitForCode(email, seen));
  await page.getByRole("button", { name: "Sign in" }).click();
  // Signed in once we've left the form: the Office, or the no-access notice.
  await page.waitForURL((url) => url.pathname !== "/sign-in" || url.searchParams.has("error"));
}

export async function signOut(page: Page) {
  await page.getByRole("button", { name: "Sign out" }).first().click();
  await expect(page).toHaveURL(/\/sign-in/);
}

export async function expectNoAxeViolations(page: Page) {
  // Measure settled colours, not a dialog halfway through its fade-in.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(
    results.violations.map(
      (v) =>
        `${v.id}: ${v.help} → ${v.nodes.map((n) => `${n.target.join(" ")} (${n.failureSummary ?? ""})`).join("; ")}`,
    ),
  ).toEqual([]);
}
