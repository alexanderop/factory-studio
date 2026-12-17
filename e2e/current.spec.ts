import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

async function openExample(page: Page, name: string) {
  await page.goto("/");
  await page.getByRole("button", { name: "Examples", exact: true }).click();
  const gallery = page.getByRole("dialog", { name: "Factory examples" });
  await gallery.getByLabel("Search examples").fill("0.2.0");
  await expect(gallery.getByText("Open Factory Spec 0.2.0", { exact: false })).toHaveCount(4);
  await gallery.getByRole("button", { name, exact: true }).click();
  await expect(page.getByText("Open Factory Spec v0.2.0")).toBeVisible();
  await expect(page.getByText("Valid YAML")).toBeVisible();
}

test("hooks show their order and enforcement in the inspector", async ({ page }) => {
  await openExample(page, "Release hooks");
  await page.getByRole("button", { name: "Edit Check", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Hook sources · 2").click();
  await expect(dialog.getByText("acme/storefront/.cursor")).toBeVisible();
  await expect(dialog.getByText(/strict · onAsk: fail_run/)).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Spec", exact: true }).click();
  await page.getByRole("button", { name: "Hooks", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Which hooks apply to a worker?" })).toBeVisible();
});

test("a shared stage can be edited and needs an explicit simulated return", async ({ page }) => {
  await openExample(page, "Shared engineering stage");
  const stage = page.getByRole("button", { name: "Edit Engineering", exact: true });
  await stage.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Worker", { exact: true })).toHaveCount(0);
  await dialog.getByLabel("Shared blueprint").fill("warp/core@1.2.3");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(stage).toContainText("warp/core@1.2.3");
  await page.getByRole("button", { name: "Play simulation" }).click();
  const sim = page.getByRole("region", { name: "Simulation" });
  await sim.getByRole("button", { name: "Next step" }).click();
  await sim.getByRole("button", { name: "Next step" }).click();
  await expect(sim.getByRole("button", { name: "Next step" })).toBeDisabled();
  await sim.getByRole("button", { name: "Simulate return" }).click();
  await sim.getByRole("button", { name: "Next step" }).click();
  await expect(sim).toContainText("Replay the original steps");
});

test("root imports show overrides, cannot be overwritten by Add stage and export unchanged", async ({
  page,
}) => {
  await openExample(page, "Shared blueprint");
  await expect(page.getByRole("heading", { name: "warp/core@^1" })).toBeVisible();
  await expect(page.getByText("gateOverrides", { exact: true }).last()).toBeVisible();
  await expect(page.getByRole("button", { name: "Play simulation" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Add stage", exact: true })).toBeDisabled();
  const download = page.waitForEvent("download");
  await page.getByLabel("Export YAML").click();
  expect(await readFile(await (await download).path(), "utf8")).toEqual(
    await readFile("src/examples/shared-blueprint.yaml", "utf8"),
  );
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(page.getByRole("button", { name: "Edit Triage" })).toBeVisible();
});

test("compare versions, open each new example and restore the original draft", async ({ page }) => {
  await page.goto("/");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  const editor = page.getByRole("textbox", { name: "Factory YAML" });
  const guide = page.getByRole("dialog", { name: "Open Factory Spec" });
  await click("YAML");
  const before = await editor.textContent();
  await click("Spec");
  await guide.getByRole("button", { name: /What’s new in 0.2.0/ }).click();
  await expect(guide.getByText('schemaVersion: "0.1"', { exact: true })).toBeVisible();
  await expect(guide.getByText('schemaVersion: "0.2.0"', { exact: true })).toBeVisible();
  await expect(guide.getByRole("link", { name: /Compare 0.1/ })).toHaveAttribute(
    "href",
    /open-factory-spec\/compare\//,
  );
  await guide.getByRole("searchbox").fill("what's new v0.2.0");
  await guide
    .getByRole("region", { name: "Search results" })
    .getByRole("button", { name: "What’s new" })
    .click();
  for (const name of [
    "Release hooks",
    "Shared engineering stage",
    "Shared blueprint",
    "Extend release notes",
  ]) {
    await guide.getByRole("button", { name: "Open " + name }).click();
    await expect(guide).not.toBeVisible();
    await click("YAML");
    await expect(editor).toContainText(name);
    await click("Undo");
    await expect(editor).toHaveText(before ?? "");
    await page.getByRole("button", { name: /Valid YAML/ }).click();
    await click("What’s new in 0.2.0");
    await expect(guide.getByRole("heading", { name: "What’s new in 0.2.0" })).toBeVisible();
  }
});

test("read the upgrade guide on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.getByRole("button", { name: "Spec", exact: true }).click();
  const guide = page.getByRole("dialog", { name: "Open Factory Spec" });
  await guide.getByLabel("Guide section", { exact: true }).selectOption({ label: "What’s new" });
  const content = guide.getByRole("region", { name: "What’s new" });
  await expect(content.getByRole("button", { name: "Open Shared blueprint" })).toBeVisible();
  expect(await content.evaluate((panel) => panel.scrollWidth <= panel.clientWidth)).toBe(true);
});

test("extend the release notes blueprint, play the inherited loop and restore the import", async ({
  page,
}) => {
  await openExample(page, "Extend release notes");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  const editor = page.getByRole("textbox", { name: "Factory YAML" });
  await click("YAML");
  const before = await editor.textContent();
  await click("Blueprint");
  await expect(page.getByRole("button", { name: "Play simulation" })).toBeDisabled();
  await page.getByText("View shared blueprint").click();
  await expect(page.locator("pre")).toContainText("Can we publish these notes?");
  await page.getByText("View shared blueprint").click();
  await click("Open playable copy");
  await expect(page.getByRole("button", { name: "Edit Review" })).toContainText("docs-editor");
  await click("Play simulation");
  const sim = page.getByRole("region", { name: "Simulation" });
  await expect(sim).toContainText(
    "Do the notes explain how to migrate from the previous release?",
    { timeout: 6500 },
  );
  await sim.getByLabel("Gate response").fill("Revise");
  await click("Respond");
  await sim.getByRole("button", { name: /requests revisions/ }).click();
  await expect(sim).toContainText("Summarize the merged changes.");
  await click("Stop simulation");
  await click("Undo");
  await click("YAML");
  await expect(editor).toHaveText(before ?? "");
  await click("Blueprint");
  await expect(page.getByRole("button", { name: "Open playable copy" })).toBeVisible();
});
