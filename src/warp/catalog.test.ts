import { parse } from "yaml";
import { describe, it, expect } from "vitest";
import { validate } from "../factory";
import contents from "./companions.json";
import catalog from "./catalog.json";
describe("Warp factory library", () => {
  it("tracks the full upstream snapshot", () => {
    expect(new Set(catalog.items.map((item) => item.id)).size).toBe(22);
    expect(catalog.items.filter((i) => i.stages)).toHaveLength(12);
  });
  it.each(catalog.items)("loads $id with its complete stage tree", (item) => {
    const result = validate(item.text);
    expect(result.issues).toEqual([]);
    expect(result.lines.size).toBe(item.stages);
    expect(result.data?.name).toBe(item.name);
    for (const file of item.files) expect(contents[file.index].length).toBeGreaterThan(0);
    expect(item.files.some((f) => f.detail === "FOREMAN")).toBe(true);
  });
  it("routes the same events to the same targets as the bundled automation files", () => {
    for (const item of catalog.items) {
      for (const file of item.files) {
        if (!file.name.endsWith("/automation.md")) continue;
        const { triggers, stage, worker, agent } = parse(
          contents[file.index].split(/^---\s*$/m)[1],
        );
        expect(file, item.name + " / " + file.name).toMatchObject({
          automation: {
            triggers: triggers.map(({ provider, event }: { provider: string; event: string }) => ({
              provider,
              event,
            })),
            ...(stage && { stage }),
            ...((worker ?? agent) && { worker: worker ?? agent }),
          },
        });
      }
    }
  });
  it("keeps Warp fields out of Open Factory Spec", () => {
    const text = catalog.items[0].text;
    expect(
      validate(text.replace("v1alpha1", '"0.1"')).issues.some((e) => e.message.includes("alias")),
    ).toBe(true);
    expect(validate(text + "unknown: true").issues.length).toBeGreaterThan(0);
  });
});
