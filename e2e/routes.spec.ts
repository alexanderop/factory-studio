import { test, expect, type Page } from "@playwright/test";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const next = (page: Page, name: string) =>
  page.getByRole("region", { name: "Next states from " + name, exact: true });

test("hover shows all choices and distinguishes each destination, including a return", async ({
  page,
}) => {
  await page.goto("/");
  const triage = button(page, "Edit Triage");
  await triage.hover();
  const panel = next(page, "Triage");
  await expect(panel.getByRole("button", { name: /^Go to / })).toHaveCount(2);
  await expect(button(page, "Go to Plan")).toHaveAccessibleDescription("Feature request");
  await expect(button(page, "Go to Implement")).toHaveAccessibleDescription("Quick fix");
  for (const [index, target] of ["Plan", "Implement"].entries()) {
    const card = button(page, "Edit " + target);
    await expect(card).toHaveAttribute("data-route", String(index + 1));
    const a = await card.boundingBox(),
      b = await panel.boundingBox();
    if (!a || !b) throw Error("Missing route");
    expect(
      a.x + a.width <= b.x ||
        b.x + b.width <= a.x ||
        a.y + a.height <= b.y ||
        b.y + b.height <= a.y,
    ).toBe(true);
  }
  await button(page, "Edit Review").hover();
  await expect(panel).toBeHidden();
  await expect(next(page, "Review").getByText("Changes requested")).toBeVisible();
  await expect(button(page, "Go to Implement")).toHaveAccessibleDescription("Changes requested");
  await expect(button(page, "Edit Ship")).toHaveAttribute("data-route", "1");
  await expect(button(page, "Edit Plan")).not.toHaveAttribute("data-route");
  await page.mouse.move(1, 1);
  await expect(next(page, "Review")).toBeHidden();
  await expect(button(page, "Edit Ship")).not.toHaveAttribute("data-route");
});

test("keyboard users can follow a route, dismiss the preview and edit", async ({ page }) => {
  await page.goto("/");
  const review = button(page, "Edit Review");
  await review.focus();
  await expect(next(page, "Review")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(button(page, "Go to Ship")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, "Edit Ship")).toBeFocused();
  await expect(button(page, "Go to End")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(next(page, "Ship")).toBeHidden();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog").getByLabel("Worker")).toHaveValue("release-agent");
});

test("the full set of Sketchcast outcomes stays visible in one lane and links to hidden stages", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "Feature delivery").click();
  await button(page, "Sketchcast").click();
  await button(page, "Edit Intake").hover();
  const panel = next(page, "Intake");
  await expect(panel.getByRole("button", { name: /^Go to / })).toHaveCount(5);
  for (const [i, target] of [
    "Reproduce · Bug fix",
    "Build · Feature",
    "Plan · Feature",
    "Plan · Refactoring",
    "Blocked",
  ].entries()) {
    await expect(button(page, "Edit " + target)).toHaveAttribute("data-route", String(i + 1));
  }
  await page.keyboard.press("Escape");
  await button(page, "Focus Bug fix").click();
  await button(page, "Edit Intake").hover();
  await expect(panel.getByRole("button", { name: /^Go to / })).toHaveCount(5);
  await expect(button(page, "Edit Build · Feature")).toHaveCount(0);
  await button(page, "Go to Feature · Build").click();
  await expect(button(page, "Edit Build · Feature")).toBeInViewport();
  await expect(next(page, "Build").getByText("bigger")).toBeVisible();
});

test("touch exploration keeps all outcomes accessible without entering the inspector", async ({
  browser,
}) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await page.goto("/");
  await button(page, "Feature delivery").tap();
  await button(page, "Sketchcast").tap();
  await button(page, "Explore routes").tap();
  await button(page, "Edit Intake").tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const panel = next(page, "Intake");
  await expect(panel).toBeInViewport({ ratio: 1 });
  await expect(button(page, "Go to Blocked")).toBeInViewport({ ratio: 1 });
  await button(page, "Go to Feature · Plan").tap();
  await expect(next(page, "Plan")).toBeVisible();
  await button(page, "Select").tap();
  await button(page, "Edit Plan · Feature").tap();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.close();
});

test("follow an outer shortcut and inspect the nested retry without changing the file", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "Feature delivery").click();
  await button(page, "Engineering review").click();
  const editor = page.getByRole("textbox", { name: "Factory YAML" });
  await button(page, "YAML").click();
  const before = await editor.textContent();
  await button(page, "Blueprint").click();
  const parent = button(page, "Edit Work");
  await expect(parent).toContainText("3 nested stages");
  await button(page, "Start").hover();
  await expect(button(page, "Go to Work")).toHaveAccessibleDescription("Already scoped");
  await expect(button(page, "Go to Research")).toHaveAccessibleDescription("Needs investigation");
  await button(page, "Dismiss routes").click();
  const group = button(page, "Explore Work workflow");
  await expect(group).toHaveAccessibleDescription(/Design, Build, Checks/);
  await group.getByText("Checks", { exact: true }).hover();
  await expect(group.getByText("Build", { exact: true }).locator("..")).toHaveClass(
    /inside-target/,
  );
  await expect(group.getByText("End", { exact: true })).toHaveClass(/inside-target/);
  await group.click();
  await button(page, "Edit Checks").hover();
  await expect(button(page, "Go to Build")).toHaveAccessibleDescription("Tests fail");
  await expect(button(page, "Go to End")).toHaveAccessibleDescription("All checks pass");
  await button(page, "Root").click();
  await expect(parent).toBeVisible();
  await button(page, "YAML").click();
  await expect(editor).toHaveText(before ?? "");
});

test("nested stage headers remain editable on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto("/");
  await button(page, "Feature delivery").click();
  await button(page, "Engineering review").click();
  const group = button(page, "Explore Work workflow");
  await expect(group).toBeInViewport({ ratio: 0.999 });
  await button(page, "Edit Work").click();
  await expect(page.getByRole("dialog").getByLabel("Worker", { exact: true })).toHaveValue(
    "tech-lead",
  );
  await button(page, "Cancel").click();
  await group.click();
  await expect(button(page, "Edit Build")).toBeVisible();
});
