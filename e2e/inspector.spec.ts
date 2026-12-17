import { expect, test, type Page } from "@playwright/test";

const edit = (page: Page, name: string) =>
  page.getByRole("button", { name: "Edit " + name, exact: true }).click();

test("expand the prompt, reorder paths, save with the keyboard and undo", async ({ page }) => {
  await page.goto("/");
  await edit(page, "Triage");
  const modal = page.getByRole("dialog", { name: "Edit Triage" });
  const prompt = modal.getByLabel("Prompt", { exact: true });
  const height = await prompt.evaluate((input) => input.clientHeight);
  await modal.getByRole("button", { name: "Expand prompt" }).click();
  expect(await prompt.evaluate((input) => input.clientHeight)).toBeGreaterThan(height);
  await expect(prompt).toBeFocused();
  const instructions = "Read the issue.\nCheck for a small fix before planning a feature.";
  await prompt.fill(instructions);
  await modal.getByRole("button", { name: "Shrink prompt" }).click();
  const first = modal.getByRole("group", { name: "Transition 1" });
  await first.getByRole("button", { name: "Move transition down" }).click();
  await expect(first.getByRole("textbox", { name: "When", exact: true })).toHaveValue("Quick fix");
  await expect(first.getByRole("combobox", { name: "Go to" })).toHaveText("Implement");
  await first.getByRole("textbox", { name: "When", exact: true }).press("ControlOrMeta+Enter");
  await expect(modal).toBeHidden();
  await edit(page, "Triage");
  await expect(prompt).toHaveValue(instructions);
  await expect(first.getByRole("combobox", { name: "Go to" })).toHaveText("Implement");
  await modal.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await edit(page, "Triage");
  await expect(first.getByRole("textbox", { name: "When", exact: true })).toHaveValue(
    "Feature request",
  );
  await expect(prompt).toHaveValue("Classify the incoming issue.");
});

test("adding a branch requires both conditions and removing it restores the unconditional route", async ({
  page,
}) => {
  await page.goto("/");
  await edit(page, "Implement");
  const modal = page.getByRole("dialog");
  await modal.getByRole("button", { name: "Add transition" }).click();
  const first = modal.getByRole("group", { name: "Transition 1" });
  const second = modal.getByRole("group", { name: "Transition 2" });
  await modal.getByRole("button", { name: "Save changes" }).click();
  await expect(first.getByRole("textbox", { name: "When", exact: true })).toBeFocused();
  await first.getByRole("textbox", { name: "When", exact: true }).fill("Ready to review");
  await second.getByRole("textbox", { name: "When", exact: true }).fill("Needs planning");
  await second.getByRole("combobox", { name: "Go to" }).click();
  await modal.getByRole("option", { name: "Plan", exact: true }).click();
  await modal.getByRole("button", { name: "Save changes" }).click();
  await edit(page, "Implement");
  await expect(second.getByRole("combobox", { name: "Go to" })).toHaveText("Plan");
  await second.getByRole("button", { name: "Remove transition" }).click();
  await first.getByRole("combobox", { name: "Choose condition" }).click();
  await modal.getByRole("option", { name: "Always", exact: true }).click();
  await modal.getByRole("button", { name: "Save changes" }).click();
  await edit(page, "Implement");
  await expect(second).toHaveCount(0);
  await expect(first.getByRole("combobox", { name: "When" })).toHaveText("Always");
});

test("on a narrow phone, edit a second human gate without losing multiline text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 710 });
  await page.goto("/");
  await edit(page, "Review");
  const modal = page.getByRole("dialog");
  await modal.getByRole("button", { name: "Add gate" }).click();
  await expect(modal.getByLabel("Gate name").last()).toHaveValue("approval-2");
  const prompt = "Check the deployment.\nCan we roll back?";
  await modal.getByLabel("Review prompt").last().fill(prompt);
  const save = modal.getByRole("button", { name: "Save changes" });
  await expect(save).toBeInViewport({ ratio: 1 });
  await save.click();
  await edit(page, "Review");
  await modal.getByText("approval-2", { exact: true }).click();
  await expect(modal.getByLabel("Review prompt").last()).toHaveValue(prompt);
  await expect(modal.getByLabel("Expected response").last()).toBeInViewport();
  await expect(save).toBeInViewport({ ratio: 1 });
  expect(await modal.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test("the stage picker distinguishes the saved destination from keyboard focus", async ({
  page,
}) => {
  await page.goto("/");
  await edit(page, "Implement");
  const modal = page.getByRole("dialog");
  const picker = modal.getByRole("combobox", { name: "Go to" });
  const list = modal.getByRole("listbox", { name: "Go to" });
  await picker.press("Enter");
  await expect(list.getByRole("option", { selected: true })).toHaveText("Review");
  await picker.press("ArrowDown");
  await picker.press("Escape");
  await expect(list).toBeHidden();
  await expect(picker).toHaveText("Review");
  await expect(picker).toBeFocused();
  await picker.press("ArrowDown");
  await picker.press("p");
  await picker.press("Enter");
  await expect(picker).toHaveText("Plan");
  await picker.click();
  await expect(list.getByRole("option", { selected: true })).toHaveText("Plan");
  await modal.getByLabel("Prompt", { exact: true }).click();
  await expect(list).toBeHidden();
  await expect(picker).toHaveText("Plan");
});

test.describe("touchscreen stage picker", () => {
  test.use({ viewport: { width: 375, height: 720 }, hasTouch: true });
  test("opens beside the selected field and allows a tap on a different stage", async ({
    page,
  }) => {
    await page.goto("/");
    await edit(page, "Review");
    const modal = page.getByRole("dialog");
    const picker = modal.getByRole("combobox", { name: "Go to" }).last();
    await picker.tap();
    const list = modal.getByRole("listbox");
    await expect(list).toBeInViewport({ ratio: 1 });
    const fieldBox = await picker.boundingBox();
    const menuBox = await list.boundingBox();
    if (!fieldBox || !menuBox) throw Error("Missing stage picker");
    expect(
      menuBox.y + menuBox.height <= fieldBox.y || menuBox.y >= fieldBox.y + fieldBox.height,
    ).toBe(true);
    await list.getByRole("option", { name: "Triage", exact: true }).tap();
    await expect(picker).toHaveText("Triage");
    await expect(list).toBeHidden();
  });
});

test("When switches between an unconditional route, suggested wording and a custom condition", async ({
  page,
}) => {
  await page.goto("/");
  const modal = page.getByRole("dialog");
  const when = modal.getByRole("combobox", { name: "When", exact: true });
  const save = modal.getByRole("button", { name: "Save changes" });
  await edit(page, "Implement");
  await expect(when).toHaveText("Always");
  await when.click();
  const custom = modal.getByRole("option", { name: "Custom condition" });
  await expect(custom).toBeInViewport({ ratio: 1 });
  await modal.getByRole("option", { name: "Succeeded" }).click();
  await save.click();
  await edit(page, "Implement");
  await expect(when).toHaveText("Succeeded");
  await when.press("Enter");
  await when.press("End");
  await when.press("Enter");
  const input = modal.getByRole("textbox", { name: "When", exact: true });
  await expect(input).toBeFocused();
  const phrase = "All checks pass\nand the reviewer agrees";
  await input.fill(phrase);
  await save.click();
  await edit(page, "Implement");
  await expect(input).toHaveValue(phrase);
  const menu = modal.getByRole("combobox", { name: "Choose condition" });
  await menu.click();
  await modal.getByRole("option", { name: "Always" }).click();
  await save.click();
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  const yaml = page.getByRole("textbox", { name: "Factory YAML" });
  await expect(yaml).toContainText("to: review");
  await expect(yaml).not.toContainText("when: Always");
});

test("a branch offers conditions on every path and never offers Always", async ({ page }) => {
  await page.goto("/");
  await edit(page, "Implement");
  const modal = page.getByRole("dialog");
  await modal.getByRole("button", { name: "Add transition" }).click();
  for (const [i, label] of ["Succeeded", "Failed"].entries()) {
    const row = modal.getByRole("group", { name: "Transition " + (i + 1) });
    await row.getByRole("combobox", { name: "Choose condition" }).click();
    await expect(modal.getByRole("option", { name: "Always" })).toHaveCount(0);
    await modal.getByRole("option", { name: label, exact: true }).click();
  }
  await modal.getByRole("button", { name: "Save changes" }).click();
  await edit(page, "Implement");
  await expect(modal.getByRole("combobox", { name: "When", exact: true })).toHaveText([
    "Succeeded",
    "Failed",
  ]);
});
