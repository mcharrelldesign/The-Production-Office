import { expect, test } from "@playwright/test";
import { E2E_OWNER } from "../../playwright.config";
import { expectNoAxeViolations, signIn } from "./support/sign-in";

test("the owner adds a Rider entry, revises it, approves it and restores an old version", async ({ page }, info) => {
  const title = `Voice check ${info.project.name}-${Date.now()}`;
  const card = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: title, exact: true }) });

  await signIn(page, E2E_OWNER);
  await page.goto("/rider");
  await expect(page.getByRole("heading", { name: "The Rider", exact: true })).toBeVisible();
  await expectNoAxeViolations(page);

  // Add: an empty body is refused without losing the title.
  await page.getByRole("button", { name: /^(Add an entry|Write an entry)$/ }).click();
  const add = page.getByRole("dialog", { name: "Add a Rider entry" });
  await add.getByLabel("Title").fill(title);
  await add.getByLabel("Section").selectOption("voice");
  await add.getByRole("button", { name: "Save" }).click();
  await expect(add.getByText("Write the guidance itself.")).toBeVisible();
  await expect(add.getByLabel("Title")).toHaveValue(title);
  await add.getByLabel("Guidance").fill("Dry and specific.");
  await expectNoAxeViolations(page);
  await add.getByRole("button", { name: "Save" }).click();
  await expect(add).toBeHidden();
  await expect(card).toContainText("Dry and specific.");
  await expect(card).toContainText("Provisional");
  await expect(card).toContainText("Version 1");

  // Revise: a new version.
  await card.getByRole("button", { name: `Edit ${title}` }).click();
  const edit = page.getByRole("dialog", { name: `Edit “${title}”` });
  await edit.getByLabel("Guidance").fill("Dry, specific, capable of restraint.");
  await edit.getByLabel("What changed").fill("Tighter");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(edit).toBeHidden();
  await expect(card).toContainText("capable of restraint");
  await expect(card).toContainText("Version 2");

  // Approve: a third, approved version with the same text.
  await card.getByRole("button", { name: `Approve ${title}` }).click();
  await expect(card).toContainText("Approved");
  await expect(card).toContainText("Version 3");
  await expect(card.getByRole("button", { name: `Approve ${title}` })).toHaveCount(0);

  // History keeps everything; restoring version 1 adds version 4, provisional again.
  await card.getByRole("link", { name: /^History of/ }).click();
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  await expect(page.getByText("Tighter")).toBeVisible();
  await expectNoAxeViolations(page);
  await page.getByRole("button", { name: "Restore version 1" }).click();
  await expect(page.getByRole("heading", { name: /^Version 4/ })).toBeVisible();
  await page.goto("/rider");
  await expect(card).toContainText("Dry and specific.");
  await expect(card).toContainText("Provisional");

  // Archive moves it out of the active list; Restore brings it back.
  await card.getByRole("button", { name: `Archive ${title}` }).click();
  await expect(card).toHaveCount(0);
  await page.getByRole("button", { name: `Restore ${title}` }).click();
  await expect(card).toContainText("Version 4");
});
