import { describe, expect, it } from "vitest";
import { stageArt, isArt, exampleArt } from "./index";
import catalog from "../warp/catalog.json";
import { validate } from "../factory";

describe("Studio illustrations", () => {
  it("covers the example library and its stages", () => {
    for (const item of catalog.items) {
      expect(isArt(exampleArt[item.id]), item.id).toBe(true);
      for (const id of validate(item.text).lines.keys())
        expect(stageArt(id), id).not.toBe("module");
    }
  });
  it("honors only built-in symbols in YAML overrides", () => {
    expect(stageArt("review", "rocket")).toBe("rocket");
    for (const key of ["constructor", "__proto__", "https://example.com/image.svg", 42, {}]) {
      expect(stageArt("review", key)).toBe("shield");
    }
  });
  it("recognizes complete words in stage IDs and distinguishes nested factories", () => {
    expect(stageArt("nightly_QA")).toBe("testTube");
    expect(stageArt("ownership")).toBe("module");
    expect(stageArt("ownership", undefined, true)).toBe("factory");
  });
});
