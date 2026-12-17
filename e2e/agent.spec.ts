import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";

test("the copied agent prompt includes the pinned spec and generates a working Studio link", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  const editor = page.getByRole("textbox", { name: "Factory YAML" });
  await editor.focus();
  await page.keyboard.press("ControlOrMeta+Home");
  await page.keyboard.insertText("# private project note\n");
  await page.getByRole("button", { name: "Agent prompt" }).click();
  const dialog = page.getByRole("dialog", { name: "Agent prompt" });
  const brief = "Triage our issues.\nAsk for approval before publishing.";
  await dialog.getByLabel("Factory idea").fill(brief);
  await dialog.getByRole("button", { name: "Preview prompt" }).click();
  const preview = await dialog.getByLabel("Full agent prompt").inputValue();
  await dialog.getByRole("button", { name: "Copy prompt" }).click();
  await expect(dialog.getByRole("status")).toContainText("Copied");
  const prompt = await page.evaluate(() => navigator.clipboard.readText());
  expect(prompt).toBe(preview);
  expect(prompt).toContain("> Triage our issues.\n> Ask for approval before publishing.");
  expect(prompt).not.toContain("private project note");
  expect(prompt).toContain((await readFile("src/spec/SPEC.md", "utf8")).trim());
  expect(prompt).toContain((await readFile("src/spec/LICENSE", "utf8")).trim());
  expect(prompt).toContain("schemas/factory.schema.json");
  await page.keyboard.press("Escape");
  await expect(editor).toContainText("private project note");

  // Run only the bundled Node snippet in this fixed test fixture, without a shell.
  const script = preview.match(/node - factory\.yaml <<'NODE'\n([\s\S]+?)\nNODE\n/)?.[1];
  if (!script) throw new Error("Missing Node link command");
  const file = "src/examples/sketchcast.yaml";
  const url = new URL(
    execFileSync(process.execPath, ["-", file], { input: script, encoding: "utf8" }).trim(),
  );
  expect(url.origin + url.pathname).toBe("https://alexanderop.github.io/factory-studio/");
  await page.goto("/" + url.hash);
  await expect(page.getByText(/Shared snapshot/)).toBeVisible();
  await expect(page.getByText("18 stages", { exact: true })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByLabel("Export YAML").click();
  expect(await readFile(await (await download).path(), "utf8")).toEqual(
    await readFile(file, "utf8"),
  );
});

test("without an idea the agent asks first, and a blocked clipboard leaves the prompt available", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 720 });
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Agent prompt" }).click();
  const dialog = page.getByRole("dialog", { name: "Agent prompt" });
  await dialog.getByRole("button", { name: "Copy prompt" }).click();
  await expect(dialog.getByRole("status")).toContainText("copy it manually");
  const prompt = dialog.getByLabel("Full agent prompt");
  await expect(prompt).toBeInViewport();
  expect(await prompt.inputValue()).toContain(
    "Start by asking what I want the factory to do. Wait for my answer.",
  );
  await dialog.getByRole("button", { name: "Close agent prompt" }).click();
  await expect(dialog).toHaveCount(0);
});
