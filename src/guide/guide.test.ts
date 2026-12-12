import { describe, expect, it } from "vitest";
import { validate } from "../factory";
import { tokensFor } from "../yaml/tokens";
import { chapters, steps, releaseNotes } from "./chapters";
import { reference } from "./reference";
import { advance, start, describe as current } from "../simulation";
describe("Open Factory Spec guide", () => {
  it("shows excerpts from a complete working factory", () => {
    for (const chapter of chapters)
      if (chapter.sample) expect(validate(chapter.sample).issues).toEqual([]);
    for (const step of steps) expect(releaseNotes).toContain(step.excerpt);
    const data = validate(releaseNotes).data;
    if (!data) throw new Error("Missing sample factory");
    const draft = advance(data, start());
    expect(draft.node).toBe("draft");
    const review = advance(data, draft);
    expect(current(data, review).gate?.[0]).toBe("signoff");
    expect(advance(data, advance(data, review, "Revise"), "draft").node).toBe("draft");
    expect(advance(data, advance(data, review, "Approve"), "end").node).toBe("end");
  });
  it("documents unique paths and keeps field descriptions in sync with editor help", () => {
    const paths = new Map(reference.map((help) => [help.path, help]));
    expect(paths.size).toBe(reference.length);
    expect(paths.get("blueprint.stages.<stage>.gates.<gate>.prompt")?.description).toContain(
      "human reviewer",
    );
    expect(paths.get("blueprint.stages.<stage>.to[].stage")?.status).toBe("Required");
    expect(paths.get("workerDefaults.harness.auth.secretName")?.status).toBe("Conditional");
    expect(paths.get("repositories[].deferred")?.detail).toContain("false");
    expect(paths.get("blueprint.stages.<stage>.prompt.file")?.description).toContain("relative");
    expect(paths.get("mcpServers.<server>.command")?.type).toBe("string");
    for (const token of tokensFor(releaseNotes)) {
      const path = token.help.path
        .replace(/stages\.(draft|review)/, "stages.<stage>")
        .replace("gates.signoff", "gates.<gate>")
        .replace(/\[\d+\]/g, "[]");
      expect(paths.get(path)?.description, path).toBe(token.help.description);
    }
  });
});
