import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { feature } from "../src/examples";

async function paste(page: Page, source: string) {
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  await page.getByRole("textbox", { name: "Factory YAML" }).focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText(source);
}

test("share a snapshot, edit it in another browser and share a new version without losing the recipient's draft", async ({
  page,
  browser,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const source =
    "# 🔧 sample\n" +
    feature
      .replace("Feature delivery", "Shared factory")
      .replace("worker: planner", "worker: planner\n      x-studio-offset: { x: 40, y: 0 }");
  await paste(page, source);
  await page.getByRole("button", { name: "Share factory" }).click();
  const link = await page.getByLabel("Factory link").inputValue();
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByText("Link copied to clipboard.")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);
  const recipient = await browser.newPage();
  try {
    await recipient.goto(page.url());
    await paste(recipient, feature.replace("Feature delivery", "My local factory"));
    await expect(recipient.getByRole("button", { name: "My local factory" })).toBeVisible();
    await recipient.goto(link);
    await expect(recipient.getByText(/Shared snapshot/)).toBeVisible();
    await expect(recipient.getByRole("button", { name: "Reset layout" })).toBeVisible();
    const download = recipient.waitForEvent("download");
    await recipient.getByLabel("Export YAML").click();
    expect(await readFile(await (await download).path(), "utf8")).toBe(source);
    await recipient.getByRole("button", { name: "Edit Plan", exact: true }).click();
    await recipient.getByLabel("Worker", { exact: true }).fill("new-worker");
    await recipient.getByRole("button", { name: "Save changes" }).click();
    await recipient.getByRole("button", { name: "Share factory" }).click();
    const next = await recipient.getByLabel("Factory link").inputValue();
    expect(next).not.toBe(link);
    await recipient.goto(next);
    await expect(recipient.getByRole("button", { name: "Edit Plan", exact: true })).toContainText(
      "new-worker",
    );
    await recipient.goto(link);
    await expect(recipient.getByRole("button", { name: "Edit Plan", exact: true })).toContainText(
      "planner",
    );
    await recipient.goto(page.url());
    await expect(recipient.getByRole("button", { name: "My local factory" })).toBeVisible();
  } finally {
    await recipient.close();
  }
});

test("broken links keep the draft available and blocked clipboard access leaves a selectable URL on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await page.goto("/#factory=v1.truncated");
  await expect(page.getByRole("alert")).toContainText("couldn’t be opened");
  await expect(page.getByRole("button", { name: "Edit Plan", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Share factory" }).click();
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByText(/copy it manually/)).toBeVisible();
  await expect(page.getByLabel("Factory link")).toHaveValue(/#factory=v1\./);
  await expect(page.getByLabel("Factory link")).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
