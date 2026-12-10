import { expect, test } from "@playwright/test";
import { E2E_OWNER } from "../../playwright.config";
import { expectNoAxeViolations, signIn } from "./support/sign-in";

test("capture an idea, tag it, link a project, marinate, archive and delete it", async ({ page }, info) => {
  const stamp = `${info.project.name}-${Date.now()}`;
  const thought = `Why is the day sheet rewritten by hand every morning? ${stamp}`;
  const project = `Morning brief ${stamp}`;
  const card = page.getByRole("listitem").filter({ hasText: stamp });

  await signIn(page, E2E_OWNER);
  await page.goto("/advance");
  await expect(page.getByRole("heading", { name: "The Advance", exact: true })).toBeVisible();

  // Nothing typed: a clear error, nothing saved.
  await page.getByRole("button", { name: "Capture" }).click();
  await expect(page.getByText("Write something first")).toBeVisible();

  // Quick capture, with a bare link.
  await page.getByLabel("What's the thought?").fill(thought);
  await page.getByLabel("Link").fill("example.com/day-sheet");
  await page.getByRole("button", { name: "Capture" }).click();
  await expect(page.getByText("Captured. It's in the inbox.")).toBeVisible();
  await expect(card).toContainText("example.com");
  await expectNoAxeViolations(page);

  // Edit: tags and a new, abstract-only project.
  await card.getByRole("button", { name: /^Edit/ }).click();
  const dialog = page.getByRole("dialog", { name: "Edit idea" });
  await dialog.getByLabel("Tags").fill("Touring, #ops, touring");
  await dialog.getByLabel("Project", { exact: true }).selectOption("new");
  await dialog.getByLabel("Project name").fill(project);
  await dialog.getByLabel("Disclosure").selectOption("abstract_only");
  await expect(dialog.getByText("keeps client, employer and product names out")).toBeVisible();
  await expectNoAxeViolations(page);
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  await expect(card).toContainText(`${project} · Exploring · Abstract only`);
  await expect(card).toContainText("#ops");
  await expect(card).toContainText("#touring");

  // Survives a reload, and search finds it.
  await page.goto(`/advance?q=${encodeURIComponent(stamp)}`);
  await expect(card).toBeVisible();

  // Marinate: off the inbox, onto the Back Burner.
  await card.getByRole("button", { name: /^Marinate/ }).click();
  await expect(card).toHaveCount(0);
  await page.goto("/back-burner");
  await expect(card).toContainText(project);
  await expectNoAxeViolations(page);

  // Archive, then delete for good (only archived ideas can be deleted).
  await card.getByRole("button", { name: /^Archive/ }).click();
  await expect(card).toHaveCount(0);
  await page.goto("/advance?view=archived");
  await card.getByRole("button", { name: /^Delete/ }).click();
  await page
    .getByRole("dialog", { name: "Delete this idea?" })
    .getByRole("button", { name: "Delete for good" })
    .click();
  await expect(card).toHaveCount(0);
  await page.reload();
  await expect(card).toHaveCount(0);
});
