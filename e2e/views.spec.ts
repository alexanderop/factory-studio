import { test, expect } from "@playwright/test";

test("the diagram and code take turns using the full workspace and retain the canvas position", async ({
  page,
}) => {
  await page.goto("/");
  const views = page.getByRole("group", { name: "Workspace view" });
  const diagram = views.getByRole("button", { name: "Blueprint" });
  const code = views.getByRole("button", { name: "YAML" });
  const stage = page.getByRole("button", { name: "Edit Triage" });
  const editor = page.getByRole("textbox", { name: "Factory YAML" });
  await expect(diagram).toHaveAttribute("aria-pressed", "true");
  await expect(stage).toBeVisible();
  await expect(editor).toBeHidden();
  await expect(page.getByRole("button", { name: "Copy YAML" })).toBeHidden();
  await page.getByRole("button", { name: "Zoom in" }).click();
  const before = await stage.boundingBox();
  await code.press("Enter");
  await expect(code).toHaveAttribute("aria-pressed", "true");
  await expect(editor).toBeVisible();
  await expect(stage).toBeHidden();
  await expect(page.getByRole("button", { name: "Add stage", exact: true })).toBeHidden();
  expect(await editor.evaluate((el) => el.clientWidth / window.innerWidth)).toBeGreaterThan(0.9);
  await diagram.press("Space");
  await expect(stage).toBeVisible();
  expect(await stage.boundingBox()).toEqual(before);
  await expect(editor).toBeHidden();
});
