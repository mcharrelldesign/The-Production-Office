import { expect, test } from "@playwright/test";
import { E2E_OWNER } from "../../playwright.config";
import { inboxIds } from "./support/local-supabase";
import { expectNoAxeViolations, signIn, signOut } from "./support/sign-in";

test("the owner invites someone, they join as an editor, and lose access when removed", async ({ page }, info) => {
  const guest = `crew-${info.project.name}-${Date.now()}@example.test`;

  // Before an invitation, the address gets the usual response and no email.
  const before = await inboxIds(guest);
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(guest);
  await page.getByRole("button", { name: "Send a code" }).click();
  await expect(page.getByRole("status")).toContainText("If that address can sign in");
  await page.waitForTimeout(1500);
  expect((await inboxIds(guest)).size).toBe(before.size);

  // Owner invites them.
  await signIn(page, E2E_OWNER);
  await expect(page).toHaveURL(/\/office$/);
  await page.goto("/crew");
  await page.getByLabel("Email").fill(guest);
  await page.getByRole("button", { name: "Invite" }).click();
  await expect(page.getByText(`Invited ${guest}`)).toBeVisible();
  await expect(page.getByRole("region", { name: /Invited, not signed in yet/ })).toContainText(guest);
  await expectNoAxeViolations(page);
  await signOut(page);

  // They sign in, land in the shared office as an editor, and can't manage the crew.
  await signIn(page, guest);
  await expect(page).toHaveURL(/\/office$/);
  await expect(page.getByText("So Much! Studios")).toBeVisible();
  await expect(page.getByText("Editor", { exact: true })).toBeVisible();
  await page.goto("/crew");
  await expect(page.getByRole("heading", { name: "The Crew", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Invite" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Remove/ })).toHaveCount(0);
  await expectNoAxeViolations(page);
  await signOut(page);

  // Owner removes them.
  await signIn(page, E2E_OWNER);
  await page.goto("/crew");
  await page.getByRole("button", { name: `Remove ${guest}` }).click();
  await expect(page.getByRole("button", { name: `Remove ${guest}` })).toHaveCount(0);
  await signOut(page);

  // They can still prove who they are, but the office is closed to them.
  await signIn(page, guest);
  await expect(page).toHaveURL(/\/sign-in\?error=no-access$/);
  await expect(page.getByText("This account isn't part of this office")).toBeVisible();
  await signOut(page);
});
