import { test, expect, type Page } from "@playwright/test";
import { parse } from "yaml";
import { readFile } from "node:fs/promises";

const sketchcast = () => readFile("src/examples/sketchcast.yaml", "utf8");

async function openSketchcast(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Examples", exact: true }).click();
  await page.getByRole("button", { name: "Sketchcast", exact: true }).click();
  await expect(page.getByText("18 stages", { exact: true })).toBeVisible();
}

test("Sketchcast is a searchable Open Factory Spec example with an unchanged YAML export", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Examples", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Factory examples" });
  await dialog.getByLabel("Search examples").fill("sketchcast");
  const card = dialog.getByRole("button", { name: "Sketchcast", exact: true });
  await expect(card).toContainText("3 playbooks");
  await dialog.getByRole("button", { name: "Dynamic", exact: true }).click();
  await expect(card).toHaveCount(0);
  await dialog.getByRole("button", { name: "Blueprints", exact: true }).click();
  await card.click();
  await expect(page.getByText("Valid YAML")).toBeVisible();
  await expect(page.getByText("Open Factory Spec v0.1")).toBeVisible();
  await expect(page.getByRole("button", { name: "Files", exact: true })).toHaveCount(0);
  const download = page.waitForEvent("download");
  await page.getByLabel("Export YAML").click();
  expect(await readFile(await (await download).path(), "utf8")).toBe(await sketchcast());
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(page.getByRole("button", { name: "Feature delivery", exact: true })).toBeVisible();
});
test("a large factory aligns equivalent stages and preserves the exact insertion route when focused", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  await page.getByRole("textbox", { name: "Factory YAML" }).focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText(await sketchcast());
  await page.getByRole("button", { name: "Blueprint", exact: true }).click();
  const builds = page.getByRole("button", { name: /^Edit Build · / });
  await expect(builds).toHaveCount(3);
  const cards = await builds.evaluateAll((nodes) =>
    nodes.map((node) => node.getBoundingClientRect()),
  );
  expect(cards[0].y).toBe(cards[1].y);
  expect(cards[1].y).toBe(cards[2].y);
  expect(cards[0].right).toBeLessThan(cards[1].left);
  expect(cards[1].right).toBeLessThan(cards[2].left);
  expect(cards[0].height).toBeGreaterThan(45);
  await expect(page.getByRole("button", { name: "End", exact: true })).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Focus Feature" }).click();
  await expect(builds).toHaveCount(1);
  const route = page.getByRole("button", {
    name: "Insert stage between Feature checks and Feature build",
  });
  await route.hover();
  await expect(page.getByText("rework → Feature build", { exact: true })).toBeVisible();
  await route.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("combobox", { name: "Insert between" })).toHaveText(
    "Feature checks → Feature build · rework",
  );
  await dialog.getByLabel("Stage name").fill("Repair");
  await dialog.getByRole("textbox", { name: "Prompt", exact: true }).fill("Inspect failures");
  await dialog.getByRole("button", { name: "Add stage" }).click();
  await expect(page.getByRole("button", { name: /^Edit Repair/ })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByLabel("Export YAML").click();
  const yaml = parse(await readFile(await (await download).path(), "utf8"));
  expect(yaml.blueprint.stages["feature-checks"].to[1].stage).toBe("repair");
  expect(yaml.blueprint.stages.repair.to).toBe("feature-build");
  expect(yaml.blueprint.stages["bug-fix-checks"].to[1].stage).toBe("bug-fix-build");
  await page.getByRole("button", { name: "Show all branches" }).click();
  await expect(builds).toHaveCount(3);
});

test("narrow canvas lets you switch branches and follows a shortcut during playback", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openSketchcast(page);
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(button("Edit Reproduce · Bug fix")).toBeInViewport();
  await button("Next branch · Feature").click();
  await expect(button("Edit Plan · Feature")).toBeInViewport();
  await button("Next branch · Refactoring").click();
  await expect(button("Edit Plan · Refactoring")).toBeInViewport();
  await button("Play").click();
  await button("Next step").click();
  await page.getByRole("button", { name: /playbook feature, size small/ }).click();
  await expect(button("Edit Build · Feature")).toBeInViewport();
  await page.getByRole("button", { name: /^bigger/ }).click();
  await expect(page.getByText("Choose a transition · Plan")).toBeVisible();
  await button("Stop simulation").click();
  await expect(button("Edit Plan · Refactoring")).toBeInViewport();
});

test("the Sketchcast starter can simulate bug reproduction through to a pull request", async ({
  page,
}) => {
  await page.goto("/");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await click("Feature delivery");
  await click("Sketchcast");
  await click("Play simulation");
  await click("Next step");
  const sim = page.getByRole("region", { name: "Simulation" });
  await sim.getByRole("button", { name: /playbook bug-fix/ }).click();
  for (const name of ["Reproduce", "Build", "Checks", "Review", "Verify"]) {
    await expect(sim).toContainText("Choose a transition · " + name);
    await sim.getByRole("button", { name: /^pass/ }).click();
  }
  await expect(sim).toContainText("Running · Pull request");
  await click("Next step");
  await expect(sim).toContainText("Completed · End");
});
