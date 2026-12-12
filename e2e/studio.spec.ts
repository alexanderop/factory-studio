import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { feature } from "../src/examples";
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) => {
    throw error;
  });
  await page.goto("/");
  await expect(page.getByText("Valid YAML")).toBeVisible();
});
test("simulation takes a shortcut, waits for the gate, loops and finishes", async ({ page }) => {
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 4000 });
  await click("Play simulation");
  await page.getByRole("button", { name: /Quick fix/ }).click({ timeout: 4000 });
  await expect(
    page.getByRole("region", { name: "Simulation" }).getByText("Write code and run tests."),
  ).toBeVisible();
  await click("Next step");
  await page.getByLabel("Gate response").fill("Please revise");
  await click("Respond");
  await page.getByRole("button", { name: /Changes requested/ }).click();
  await click("Next step");
  await page.getByLabel("Gate response").fill("Approve");
  await click("Respond");
  await page.getByRole("button", { name: /Approved/ }).click();
  await click("Next step");
  await expect(page.getByText("Completed · End")).toBeVisible();
  await click("Back to editing");
  await expect(page.getByRole("button", { name: "Play simulation" })).toBeVisible();
});
test("add a stage, edit it and export YAML, then undo and redo", async ({ page }) => {
  await page.getByText("Add stage").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Stage name").fill("Unit tests");
  await dialog.getByLabel("Prompt").fill("Test the patch");
  await dialog.getByRole("button", { name: "Add stage" }).click();
  await expect(page.getByRole("button", { name: "Edit Unit tests" })).toBeVisible();
  await page.getByRole("button", { name: "Edit Unit tests" }).click();
  await dialog.getByLabel("Worker").fill("test-runner");
  await dialog.getByText("Add gate").click();
  await dialog.getByText("Save changes").click();
  await expect(page.getByText("test-runner", { exact: true }).last()).toBeVisible();
  await page.getByLabel("Undo").click();
  await expect(page.getByRole("button", { name: "Edit Unit tests" })).toContainText("task-worker");
  await page.getByLabel("Redo").click();
  await expect(page.getByRole("button", { name: "Edit Unit tests" })).toContainText("test-runner");
  await expect(page.getByRole("textbox", { name: "Factory YAML" })).toContainText("test-runner");
  await page.reload();
  await expect(page.getByRole("button", { name: "Edit Unit tests" })).toContainText("test-runner");
  const result = page.waitForEvent("download");
  await page.getByLabel("Export YAML").click();
  const text = await readFile(await (await result).path(), "utf8");
  expect(text).toContain("to: unit-tests");
  expect(text).toContain("worker: test-runner");
});
test("paste invalid YAML, recover, and create the first stage of a new factory", async ({
  page,
}) => {
  const editor = page.getByRole("textbox", { name: "Factory YAML" });
  async function paste(value: string) {
    await editor.focus();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.insertText(value);
  }
  await paste(feature.replace("to: triage", "to: missing"));
  await expect(page.getByText(/Expected a sibling stage/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Play simulation" })).toBeDisabled();
  await paste(feature.replace("triage-agent", "intake-specialist"));
  await expect(page.getByRole("button", { name: "Edit Triage" })).toContainText(
    "intake-specialist",
  );
  await page.getByRole("button", { name: "Feature delivery" }).click();
  await page.getByText("New factory").click();
  await page.getByText("Add first stage").click();
  await page.getByLabel("Stage name").fill("Build");
  await page.getByLabel("Prompt").fill("Create the app");
  await page.getByRole("dialog").getByRole("button", { name: "Add stage" }).click();
  await expect(page.getByRole("button", { name: "Edit Build" })).toBeVisible();
});
test("dragging persists layout and inserting on a branch rewrites the right target", async ({
  page,
}) => {
  const plan = page.getByRole("button", { name: "Edit Plan" });
  const box = await plan.boundingBox();
  if (!box) throw new Error("Missing plan");
  await page.mouse.move(box.x + 85, box.y + 30);
  await page.mouse.down();
  await page.mouse.move(box.x + 30, box.y + 30, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByRole("textbox", { name: "Factory YAML" })).toContainText(
    "x-studio-offset",
  );
  await page.reload();
  await expect(page.getByRole("button", { name: "Reset layout" })).toBeVisible();
  expect((await plan.boundingBox())?.x).toBeLessThan(box.x - 40);
  await page.getByRole("button", { name: "Reset layout" }).click();
  await expect(page.getByRole("textbox", { name: "Factory YAML" })).not.toContainText(
    "x-studio-offset",
  );
  const insert = page.getByRole("button", { name: "Insert stage between Triage and Implement" });
  await insert.hover();
  await insert.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Insert between")).toHaveValue(/Quick fix/);
  await dialog.getByLabel("Stage name").fill("Reproduce");
  await dialog.getByLabel("Prompt").fill("Check the bug");
  await dialog.getByRole("button", { name: "Add stage" }).click();
  await expect(page.getByRole("textbox", { name: "Factory YAML" })).toContainText(
    "stage: reproduce",
  );
});
test("mobile switches from blueprint to editing and plays a nested factory", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Factory YAML" })).toBeVisible();
  await page.getByRole("button", { name: "Feature delivery" }).click();
  await page.getByText("Release checks").click();
  await page.getByRole("button", { name: "Blueprint", exact: true }).click();
  await page.getByRole("button", { name: "Edit Verify" }).click();
  await page.getByText("Open nested workflow").click();
  await expect(page.getByRole("button", { name: "Edit Audit" })).toBeVisible();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Next step" }).click();
  await expect(page.getByRole("region", { name: "Simulation" })).toContainText(
    "Run the test suite.",
  );
});
