import { expect, test } from "@playwright/test";
import { E2E_OWNER } from "../../playwright.config";
import { expectNoAxeViolations, signIn } from "./support/sign-in";

test("generate concepts from an idea, then shortlist, marinate, reject and reconsider", async ({ page }, info) => {
  const stamp = `${info.project.name}-${Date.now()}`;
  const thought = `Why is the advance rewritten into a group text? ${stamp}`;

  await signIn(page, E2E_OWNER);
  await page.goto("/advance");
  await page.getByLabel("What's the thought?").fill(thought);
  await page.getByRole("button", { name: "Capture" }).click();
  await expect(page.getByText("Captured. It's in the inbox.")).toBeVisible();

  // From the idea straight to the Whiteboard, with the idea preselected.
  await page
    .getByRole("listitem")
    .filter({ hasText: stamp })
    .getByRole("link", { name: /^Generate concepts from/ })
    .click();
  await expect(page.getByRole("heading", { name: "The Whiteboard", exact: true })).toBeVisible();
  await expect(page.getByText("Stand-in generator")).toBeVisible();
  await page.getByLabel("How many").selectOption("3");
  await page.getByRole("button", { name: "Generate concepts" }).click();
  await expect(page.getByText("3 new concepts awaiting a decision.")).toBeVisible();

  const mine = page
    .getByRole("list", { name: "Awaiting decision" })
    .getByRole("listitem")
    .filter({ hasText: stamp.slice(0, 20) });
  await expect(mine).toHaveCount(3);
  await expect(mine.first()).toContainText("Mock");
  await expectNoAxeViolations(page);

  const titles = await mine.getByRole("heading", { level: 3 }).allTextContents();
  const [first, second, third] = titles;

  await page
    .getByRole("button", { name: `Shortlist “${first}”` })
    .first()
    .click();
  await expect(page.getByRole("button", { name: `Shortlist “${first}”` })).toHaveCount(
    titles.filter((t) => t === first).length - 1,
  );

  await page
    .getByRole("button", { name: `Marinate “${second}”` })
    .first()
    .click();

  await page
    .getByRole("button", { name: `Reject “${third}”` })
    .first()
    .click();
  const dialog = page.getByRole("dialog", { name: "Reject this concept?" });
  await dialog.getByLabel("Why not?").fill("Too LinkedIn");
  await dialog.getByRole("button", { name: "Reject" }).click();
  await expect(dialog).toBeHidden();

  await page.goto("/whiteboard?view=shortlisted");
  await expect(page.getByRole("list", { name: "Shortlisted" })).toContainText(stamp.slice(0, 20));

  await page.goto("/back-burner");
  await expect(page.getByRole("list", { name: "Marinating concepts" })).toContainText(stamp.slice(0, 20));
  await expectNoAxeViolations(page);

  await page.goto("/whiteboard?view=rejected");
  const rejected = page
    .getByRole("list", { name: "Rejected" })
    .getByRole("listitem")
    .filter({ hasText: stamp.slice(0, 20) });
  await expect(rejected).toHaveCount(1);
  await rejected.getByRole("button", { name: /^Reconsider/ }).click();
  await expect(rejected).toHaveCount(0);
});
