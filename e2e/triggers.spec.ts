import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("starter logos open the matching demo without changing factory.yaml", async ({ page }) => {
  await page.goto("/");
  await button(page, "YAML").click();
  const yaml = page.getByRole("textbox", { name: "Factory YAML" });
  await expect(yaml).toContainText("Feature delivery");
  const before = await yaml.textContent();
  await button(page, "Blueprint").click();
  const teams = button(page, "Microsoft Teams triggers for Start");
  const logo = teams.getByAltText("Microsoft Teams");
  await expect
    .poll(() => logo.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await teams.hover();
  await expect(button(page, "Start")).toHaveClass(/trigger-target/);
  await expect(teams).toHaveAccessibleDescription(/App mentioned/);
  await teams.click();
  const viewer = page.getByRole("dialog", { name: "Example files" });
  await expect(viewer).toContainText("Read-only example");
  await expect(viewer).toContainText("provider: teams");
  await expect(viewer).toContainText("event: app_mention");
  await viewer.getByLabel("Companion file").selectOption("automations/linear-issue/automation.md");
  await expect(viewer).toContainText("event: agent_session_created");
  await button(page, "Close").click();
  await button(page, "YAML").click();
  await expect(yaml).toHaveText(before ?? "");
});

test("Warp events distinguish the foreman and nested stage targets", async ({ page }) => {
  await page.goto("/");
  await button(page, "Examples").click();
  await button(page, "Warp default blueprint").click();
  await expect(button(page, "GitHub triggers for Start")).toContainText("8 events");
  await expect(button(page, "Slack triggers for Start")).toContainText("2 events");
  const linear = button(page, "Linear triggers for Start");
  await expect(linear).toBeVisible();
  await button(page, "GitHub triggers for Review").click();
  const viewer = page.getByRole("dialog", { name: "Example files" });
  await expect(viewer).toContainText("stage: review");
  await expect(viewer).toContainText("pull_request_labeled");
  await button(page, "Close").click();
  await button(page, "Explore Work workflow").click();
  await expect(linear).toHaveCount(0);
  await button(page, "GitHub triggers for Implement").click();
  await expect(viewer).toContainText("stage: implement");
  await expect(viewer).toContainText("pull_request_review_submitted");
});

test.describe("touchscreen triggers", () => {
  test.use({ hasTouch: true, viewport: { width: 393, height: 852 } });
  test("tap the Linear card on a phone", async ({ page }) => {
    await page.goto("/");
    const linear = button(page, "Linear triggers for Start");
    await expect(linear).toBeInViewport({ ratio: 1 });
    await expect(linear.getByAltText("Linear")).toBeVisible();
    await linear.tap();
    await expect(page.getByRole("dialog", { name: "Example files" })).toContainText(
      "provider: linear",
    );
  });
});
