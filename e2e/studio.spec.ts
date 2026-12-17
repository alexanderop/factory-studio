import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { feature } from "../src/examples";
import { artKeys } from "../src/art";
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
  await dialog.getByLabel("Choose stage icon").click();
  await dialog.getByRole("button", { name: "Gauge", exact: true }).click();
  await dialog.getByRole("textbox", { name: "Prompt", exact: true }).fill("Test the patch");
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
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Factory YAML" })).toContainText("test-runner");
  await page.reload();
  await expect(page.getByRole("button", { name: "Edit Unit tests" })).toContainText("test-runner");
  const result = page.waitForEvent("download");
  await page.getByLabel("Export YAML").click();
  const text = await readFile(await (await result).path(), "utf8");
  expect(text).toContain("to: unit-tests");
  expect(text).toContain("worker: test-runner");
  expect(text).toContain("x-studio-icon: gauge");
});
test("paste invalid YAML, recover, and create the first stage of a new factory", async ({
  page,
}) => {
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  const editor = page.getByRole("textbox", { name: "Factory YAML" });
  async function paste(value: string) {
    await editor.focus();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.insertText(value);
  }
  await paste(feature.replace("to: triage", "to: missing"));
  await expect(page.getByText(/Expected a sibling stage/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Play simulation" })).toBeDisabled();
  await page.getByRole("button", { name: "Blueprint", exact: true }).click();
  await expect(page.getByRole("button", { name: /Fix YAML/ })).toBeVisible();
  await page.getByRole("button", { name: /Expected a sibling stage/ }).click();
  await expect(editor).toBeVisible();
  await paste(feature.replace("triage-agent", "intake-specialist"));
  await page.getByRole("button", { name: "Blueprint", exact: true }).click();
  await expect(page.getByRole("button", { name: "Edit Triage" })).toContainText(
    "intake-specialist",
  );
  await page.getByRole("button", { name: "Feature delivery" }).click();
  await page.getByText("New factory").click();
  await page.getByText("Add first stage").click();
  await page.getByLabel("Stage name").fill("Build");
  await page.getByRole("textbox", { name: "Prompt", exact: true }).fill("Create the app");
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
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Factory YAML" })).toContainText(
    "x-studio-offset",
  );
  await page.reload();
  await expect(page.getByRole("button", { name: "Reset layout" })).toBeVisible();
  expect((await plan.boundingBox())?.x).toBeLessThan(box.x - 40);
  await page.getByRole("button", { name: "Reset layout" }).click();
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Factory YAML" })).not.toContainText(
    "x-studio-offset",
  );
  await page.getByRole("button", { name: "Blueprint", exact: true }).click();
  const insert = page.getByRole("button", { name: "Insert stage between Triage and Implement" });
  await insert.hover();
  await insert.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("combobox", { name: "Insert between" })).toHaveText(/Quick fix/);
  await dialog.getByLabel("Stage name").fill("Reproduce");
  await dialog.getByRole("textbox", { name: "Prompt", exact: true }).fill("Check the bug");
  await dialog.getByRole("button", { name: "Add stage" }).click();
  await page.getByRole("button", { name: "YAML", exact: true }).click();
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

test("browse the complete Warp library and load every factory", async ({ page }) => {
  test.setTimeout(60000);
  const gallery = page.getByRole("dialog", { name: "Factory examples" });
  const open = () => page.getByRole("button", { name: "Examples", exact: true }).click();
  await open();
  await gallery.getByRole("button", { name: "Dynamic", exact: true }).click();
  await expect(gallery.getByText("Dynamic", { exact: true })).toHaveCount(11);
  await gallery.getByRole("button", { name: "Blueprints", exact: true }).click();
  await expect(gallery.getByText(/^\d+ stages$/)).toHaveCount(15);
  await gallery.getByRole("button", { name: "All", exact: true }).click();
  const cards = await gallery
    .locator(".example-card")
    .filter({ hasNotText: "Open Factory Spec" })
    .getByRole("strong")
    .allTextContents();
  expect(cards.length).toBe(22);
  const pictures = await gallery
    .locator(".example-heading .art use")
    .evaluateAll((icons) => icons.map((icon) => icon.getAttribute("href")));
  expect(new Set(pictures).size).toBe(27);
  for (const name of cards) {
    await gallery.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("button", { name, exact: true })).toBeVisible();
    await expect(page.getByText("Warp v1alpha1 · compatibility")).toBeVisible();
    await page.getByRole("button", { name: "YAML", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Factory YAML" })).toContainText("v1alpha1");
    await expect(page.getByRole("button", { name: "Files", exact: true })).toBeVisible();
    await open();
  }
  await page.keyboard.press("Escape");
  await expect(gallery).not.toBeVisible();
});
test("search, read bundled files and edit a dynamic example", async ({ page }) => {
  await page.getByRole("button", { name: "Examples", exact: true }).click();
  await page.getByLabel("Search examples").fill("common automations");
  await page.getByRole("button", { name: "Common automations", exact: true }).click();
  await page.getByRole("button", { name: /ci-failure-triage/ }).click();
  await expect(page.getByRole("dialog")).toContainText("workflow_run_completed");
  await page.getByLabel("Companion file").selectOption("workers/maintainer/worker.md");
  await expect(page.getByRole("dialog")).toContainText("workerRole: FOREMAN");
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByText("Add stage").click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Stage name").fill("Investigate");
  await form.getByRole("textbox", { name: "Prompt", exact: true }).fill("Check the CI run");
  await form.getByRole("button", { name: "Add stage" }).click();
  await expect(page.getByRole("button", { name: "Edit Investigate" })).toContainText("maintainer");
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Factory YAML" })).toContainText(
    "alias: Maintenance",
  );
  await page.getByRole("button", { name: "Blueprint", exact: true }).click();
  await page.getByLabel("Undo").click();
  await expect(page.getByText("Factory overview")).toBeVisible();
  await page.getByLabel("Undo").click();
  await expect(page.getByRole("button", { name: "Feature delivery" })).toBeVisible();
});
test("open a Warp blueprint on mobile, export its original YAML and simulate a human gate", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 852 });
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await click("Examples");
  await click("Human gate");
  const download = page.waitForEvent("download");
  await click("Export YAML");
  const text = await readFile(await (await download).path(), "utf8");
  expect(text).toContain("schemaVersion: v1alpha1");
  expect(text).toContain("name: blueprint-human-gate");
  await click("Play");
  await expect(page.getByLabel("Gate response")).toBeVisible({ timeout: 5000 });
  await page.getByLabel("Gate response").fill("Customers");
  await click("Respond");
  await page.getByRole("button", { name: /audience-choice selects customers/ }).click();
  await expect(page.getByRole("region", { name: "Simulation" })).toContainText("Running · Write");
  await click("Next step");
  await expect(page.getByText("Completed · End")).toBeVisible();
});
test("stage icons follow edits, history, reload and playback", async ({ page }) => {
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  const stage = page.getByRole("button", { name: "Edit Triage", exact: true });
  const picture = stage.locator("svg.art use");
  await stage.click();
  await click("Choose stage icon");
  const icons = page.getByRole("group", { name: "Stage icons" });
  const sizes = await icons
    .locator("svg.art")
    .evaluateAll((nodes) => nodes.map((node) => (node as SVGGraphicsElement).getBBox().width));
  expect(sizes.length).toBe(artKeys.length);
  await expect(icons.getByRole("button", { name: "Clapperboard" })).toBeVisible();
  expect(Math.min(...sizes)).toBeGreaterThan(0);
  await icons.getByRole("button", { name: "Rocket", exact: true }).click();
  await click("Save changes");
  await expect(picture).toHaveAttribute("href", "#art-rocket");
  const yaml = page.getByRole("textbox", { name: "Factory YAML" });
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  await expect(yaml).toContainText("x-studio-icon: rocket");
  await page.getByRole("button", { name: "Blueprint", exact: true }).click();
  await click("Undo");
  await expect(picture).toHaveAttribute("href", "#art-inbox");
  await click("Redo");
  await expect(picture).toHaveAttribute("href", "#art-rocket");
  await page.reload();
  await expect(picture).toHaveAttribute("href", "#art-rocket");
  await click("Play simulation");
  await expect(
    page.getByRole("region", { name: "Simulation" }).locator(".art use"),
  ).toHaveAttribute("href", "#art-rocket");
  await click("Stop simulation");
  await page.setViewportSize({ width: 393, height: 852 });
  await stage.click();
  await click("Choose stage icon");
  expect(await icons.evaluate((panel) => panel.scrollWidth <= panel.clientWidth)).toBe(true);
  await page.keyboard.press("Home");
  await icons.getByRole("button", { name: "Automatic" }).press("Enter");
  await click("Save changes");
  await expect(picture).toHaveAttribute("href", "#art-inbox");
  await click("YAML");
  await expect(yaml).not.toContainText("x-studio-icon");
});
test("hover help distinguishes YAML fields, highlights roles and jumps to a stage", async ({
  page,
}) => {
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  const editor = page.getByRole("textbox", { name: "Factory YAML" });
  const tip = page.getByRole("tooltip");
  const token = (text: string) => editor.getByText(text, { exact: true }).first();
  await token("schemaVersion").hover();
  await expect(tip).toContainText("Required");
  await expect(tip).toContainText('Use "0.2.0" in quotes');
  await token("prompt").hover();
  await expect(tip).toContainText("blueprint.stages.triage.prompt");
  await expect(tip).toContainText("Conditional");
  const colors = await Promise.all(
    ["blueprint", "prompt", "triage-agent", "triage", "Quick fix", "Feature delivery"].map(
      (value) => token(value).evaluate((el) => getComputedStyle(el).color),
    ),
  );
  expect(new Set(colors).size).toBe(6);
  await token("triage").hover();
  await tip.getByRole("button", { name: "Go to line 17" }).click();
  await expect(tip).not.toBeVisible();
  await expect(editor.locator(".cm-activeLine")).toContainText("triage:");
  await page.keyboard.press("F1");
  await expect(tip).toContainText("Reserved names");
  await page.keyboard.press("Escape");
  await expect(tip).not.toBeVisible();
  await token("triage").click();
  await page.keyboard.press("F12");
  await expect(editor.locator(".cm-activeLine")).toContainText("triage:");
});
test("pasted flow YAML shows type, default and enum help even while editing", async ({ page }) => {
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  const editor = page.getByRole("textbox", { name: "Factory YAML" });
  await editor.focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText(
    'schemaVersion: "0.1"\nname: Project\nrepositories: [{owner: acme, name: app, deferred: true}]\nworkerDefaults: {harness: {type: codex, model: auto, auth: {source: environment}}}\n',
  );
  const tip = page.getByRole("tooltip");
  await editor.getByText("true", { exact: true }).hover();
  await expect(tip).toContainText("boolean");
  await expect(tip).toContainText("Default · false");
  await editor.getByText("environment", { exact: true }).hover();
  await expect(tip).toContainText("Allowed values · secret, environment");
  await page.keyboard.insertText("typo: true");
  await expect(tip).not.toBeVisible();
  await editor.getByText("typo", { exact: true }).hover();
  await expect(tip).toContainText("Available fields");
  await expect(tip).toContainText("Unknown");
});

test.describe("touchscreen YAML tools", () => {
  test.use({ hasTouch: true });
  test("autocomplete works from the toolbar without a keyboard shortcut", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.getByRole("button", { name: "YAML", exact: true }).tap();
    const editor = page.getByRole("textbox", { name: "Factory YAML" });
    await editor.focus();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Backspace");
    await page.getByRole("button", { name: /Autocomplete/ }).tap();
    const starter = page.getByRole("option", { name: /Starter YAML/ });
    await expect(starter).toBeInViewport({ ratio: 1 });
    await starter.tap();
    await expect(page.getByText("Valid YAML")).toBeVisible();
    await expect(editor).toContainText("name: My factory");
  });
  test("tap a field to read its rules on a narrow screen", async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await page.getByRole("button", { name: "YAML", exact: true }).tap();
    const editor = page.getByRole("textbox", { name: "Factory YAML" });
    await editor.getByText("triage", { exact: true }).first().tap();
    const tip = page.getByRole("tooltip");
    await expect(tip).toContainText("blueprint.start.to");
    expect(await tip.evaluate((el) => el.getBoundingClientRect().right <= window.innerWidth)).toBe(
      true,
    );
    await tip.getByRole("button", { name: "Go to line 17" }).tap();
    await expect(editor.locator(".cm-activeLine")).toContainText("triage:");
  });
});

test("read the spec, loop through a review and search the field reference without losing the run", async ({
  page,
}) => {
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  const editor = page.getByRole("textbox", { name: "Factory YAML" });
  const before = await editor.textContent();
  await click("Play simulation");
  const choice = page.getByRole("button", { name: /Quick fix/ });
  await expect(choice).toBeVisible();
  await click("Spec");
  const guide = page.getByRole("dialog", { name: "Open Factory Spec" });
  await expect(guide.getByRole("link", { name: "Official spec" })).toHaveAttribute(
    "href",
    /open-factory-spec.*SPEC.md/,
  );
  await click("Start drafting");
  await click("Send to review");
  await expect(guide.locator("pre")).toContainText("signoff");
  await click("Request revision");
  await expect(guide.getByRole("heading", { name: "The writer drafts the notes" })).toBeVisible();
  await click("Send to review");
  await click("Approve");
  await expect(guide.getByRole("heading", { name: "The workflow is complete" })).toBeVisible();
  await click("Start over");
  await click("First factory");
  await expect(guide.locator("pre")).toContainText('schemaVersion: "0.2.0"');
  await click("Field reference");
  const search = guide.getByRole("searchbox");
  await search.fill("harness.auth.secretName");
  await expect(
    guide.getByText("workerDefaults.harness.auth.secretName", { exact: true }),
  ).toBeVisible();
  await search.fill("no-such-config");
  await expect(guide.getByText(/No matching topics/)).toBeVisible();
  await search.fill("foreman");
  await guide
    .getByRole("region", { name: "Search results" })
    .getByRole("button", { name: "Workers & defaults" })
    .click();
  await expect(guide.getByRole("heading", { name: "Who does the work?" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(guide).not.toBeVisible();
  await expect(choice).toBeVisible();
  await click("YAML");
  await expect(choice).toBeVisible();
  await expect(editor).toHaveText(before ?? "");
});
test("open documentation and switch sections on mobile and tablet", async ({ page }) => {
  for (const width of [393, 540]) {
    await page.setViewportSize({ width, height: 820 });
    await page.getByRole("button", { name: "Spec", exact: true }).click();
    const guide = page.getByRole("dialog", { name: "Open Factory Spec" });
    await expect(guide.getByText("A task arrives")).toBeVisible();
    const topics = guide.getByLabel("Guide section", { exact: true });
    await topics.selectOption({ label: "Nested workflows" });
    await expect(guide.getByRole("heading", { name: "Return to the parent" })).toBeVisible();
    expect(
      await guide.getByRole("region").evaluate((panel) => panel.scrollWidth <= panel.clientWidth),
    ).toBe(true);
    await guide.getByRole("button", { name: "Close guide" }).click();
    await page
      .getByRole("button", { name: width === 393 ? "YAML" : "Blueprint", exact: true })
      .click();
  }
});

test("autocomplete inserts a starter and linked blueprint fields and updates the canvas", async ({
  page,
}) => {
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  const editor = page.getByRole("textbox", { name: "Factory YAML" });
  const keys = page.keyboard;
  await editor.focus();
  await keys.press("ControlOrMeta+a");
  await keys.type("fac");
  await expect(page.getByRole("option", { name: /factory.*Starter YAML/i })).toBeVisible();
  await keys.press("Tab");
  await expect(page.getByText("Valid YAML")).toBeVisible();
  await page.getByRole("button", { name: "Blueprint", exact: true }).click();
  await expect(page.getByText("No blueprint yet")).toBeVisible();
  await expect(page.getByText("Quick fix", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  await editor.focus();
  await keys.type("Release");
  await keys.press("Tab");
  await keys.press("Tab");
  await keys.type("blu");
  await expect(page.getByRole("option", { name: /blueprint/ })).toBeVisible();
  await keys.press("Enter");
  await keys.type("compile");
  await keys.press("Tab");
  await keys.type("compiler");
  await keys.press("Tab");
  await keys.type("Build the app.");
  await expect(editor).toContainText("to: compile");
  await expect(editor).toContainText("name: Release");
  await expect(page.getByText("Valid YAML")).toBeVisible();
  await page.getByRole("button", { name: "Blueprint", exact: true }).click();
  await expect(page.getByRole("button", { name: "Edit Compile" })).toContainText("compiler");
  await page.getByRole("button", { name: "Play simulation" }).click();
  await expect(page.getByRole("region", { name: "Simulation" })).toContainText("Build the app.");
});
test("autocomplete supports manual invocation, field help, quoted versions, and scoped destinations", async ({
  page,
}) => {
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  const editor = page.getByRole("textbox", { name: "Factory YAML" });
  const keys = page.keyboard;
  await editor.focus();
  await keys.press("ControlOrMeta+a");
  await keys.press("Backspace");
  await keys.press("Control+Space");
  await expect(page.getByRole("option", { name: /schemaVersion/ })).toBeVisible();
  await keys.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await page.getByRole("button", { name: /Autocomplete/ }).click();
  await keys.type("sch");
  await expect(page.getByText(/Use "0.2.0" in quotes/)).toBeVisible();
  await keys.press("Enter");
  await page.getByRole("option", { name: /Open Factory/ }).click();
  await expect(editor).toContainText('schemaVersion: "0.2.0"');
  await keys.press("ControlOrMeta+a");
  await keys.insertText(feature.replace("to: triage", "to: "));
  await editor.getByText("to", { exact: true }).first().click();
  await keys.press("End");
  await keys.press("Control+Space");
  await expect(page.getByRole("option", { name: /triage/ })).toBeVisible();
  await expect(page.getByRole("option", { name: /Finish scope/ })).toHaveCount(0);
  await keys.type("tri");
  await expect(page.getByRole("option")).toHaveCount(1);
  await keys.press("Tab");
  await expect(page.getByText("Valid YAML")).toBeVisible();
  await expect(editor).toContainText("to: triage");
  await keys.press("ControlOrMeta+z");
  await expect(editor).not.toContainText("to: triage");
});
