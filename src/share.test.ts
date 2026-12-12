import { describe, expect, it } from "vitest";
import { readShare, shareUrl } from "./share";
import { feature } from "./examples";

const page = "https://example.test/factory-studio/";

describe("factory links", () => {
  it("keeps the Pages path and exact source without copying query parameters or old links", async () => {
    const source = "\uFEFF# 🔧 Veränderungen\r\n" + feature.repeat(30);
    const link = await shareUrl(source, page + "?private=1#factory=old");
    expect(link.startsWith(page + "#factory=v1.")).toBe(true);
    expect(link.length).toBeLessThan(source.length);
    expect(await readShare(new URL(link).hash)).toBe(source);
  });
  it("rejects malformed, oversized and truncated fragments", async () => {
    const { hash } = new URL(await shareUrl(feature, page));
    for (const bad of [
      hash.slice(0, -6),
      "#factory=v1.!",
      "#factory=v1.",
      "#factory=v2.foo",
      "#factory=v1." + "A".repeat(65536),
    ]) {
      await expect(readShare(bad)).rejects.toThrow();
    }
  });
  it("bounds both encoding and expansion", async () => {
    const source = "x".repeat(256 * 1024 + 1);
    await expect(shareUrl(source, page)).rejects.toThrow(RangeError);
    const zipped = new Blob([source]).stream().pipeThrough(new CompressionStream("gzip"));
    const bytes = new Uint8Array(await new Response(zipped).arrayBuffer());
    const encoded = btoa(String.fromCharCode(...bytes))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replace(/=+$/, "");
    await expect(readShare("#factory=v1." + encoded)).rejects.toThrow(RangeError);
  });
});
