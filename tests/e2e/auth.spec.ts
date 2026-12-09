import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { E2E_OWNER } from "../../playwright.config";
import { inboxIds, waitForCode } from "./support/local-supabase";

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

async function requestCode(page: Page, email: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send a code" }).click();
  await expect(page.getByLabel("Code")).toBeVisible();
}

test("protected pages send visitors to sign-in, remembering where they were going", async ({ page }) => {
  await page.goto("/office");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Foffice$/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expectNoAxeViolations(page);
});

test("a non-owner address gets the same response, and no email", async ({ page }) => {
  const stranger = "stranger@example.test";
  const before = await inboxIds(stranger);
  await page.goto("/sign-in");
  await requestCode(page, stranger);
  await expect(page.getByRole("status")).toContainText("If that address belongs to this office");
  await page.waitForTimeout(1500);
  expect((await inboxIds(stranger)).size).toBe(before.size);
});

test("the owner signs in with an email code, stays signed in, and signs out", async ({ page }) => {
  const seen = await inboxIds(E2E_OWNER);
  await page.goto("/office");
  await requestCode(page, E2E_OWNER);
  const code = await waitForCode(E2E_OWNER, seen);

  // A wrong code is refused with a plain message.
  const wrong = code === "000000" ? "111111" : "000000";
  await page.getByLabel("Code").fill(wrong);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("That code is wrong or has expired")).toBeVisible();

  await page.getByLabel("Code").fill(code);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/office$/);
  await expect(page.getByRole("heading", { name: "The Office", exact: true })).toBeVisible();
  await expect(page.getByText("So Much! Studios")).toBeVisible();
  await expectNoAxeViolations(page);

  // The session survives a reload, and sign-in now bounces back to the Office.
  await page.reload();
  await expect(page.getByText("So Much! Studios")).toBeVisible();
  await page.goto("/sign-in");
  await expect(page).toHaveURL(/\/office$/);

  await page.getByRole("button", { name: "Sign out" }).first().click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goto("/office");
  await expect(page).toHaveURL(/\/sign-in\?next=/);
});

test("an off-site ?next= is ignored after sign-in", async ({ page }) => {
  const seen = await inboxIds(E2E_OWNER);
  await page.goto("/sign-in?next=https%3A%2F%2Fevil.example%2F");
  await requestCode(page, E2E_OWNER);
  await page.getByLabel("Code").fill(await waitForCode(E2E_OWNER, seen));
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/localhost:3100\/office$/);
  await page.getByRole("button", { name: "Sign out" }).first().click();
});
