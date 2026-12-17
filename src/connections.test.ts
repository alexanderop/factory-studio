import { describe, expect, it } from "vitest";
import { connector, ports } from "./connections";
import { engineering } from "./examples";
import { scopeAt, validate } from "./factory";
import type { Box } from "./parallel";
const origin = { x: 0, y: 0, w: 200, h: 60 };

describe("diagram connections", () => {
  it("uses separate ports in screen order without changing route order", () => {
    const data = validate(engineering).data;
    if (!data) throw Error("Invalid Engineering review starter");
    const scope = scopeAt(data, []);
    if (!scope) throw Error("Missing scope");
    const boxes = new Map<string, Box>([
      ["start", origin],
      ["research", { ...origin, x: 120, y: 120 }],
      ["work", { ...origin, x: -120, y: 120 }],
    ]);
    const split = ports(scope, boxes, {
      trunk: ["start"],
      exits: [],
      lanes: [
        { keys: ["research"], label: "Research", condition: "" },
        { keys: ["work"], label: "Work", condition: "" },
      ],
    });
    const pair = split.get("start");
    expect(pair?.[0].start).toBeGreaterThan(0);
    expect(pair?.[1].start).toBeLessThan(0);
  });
  it("keeps arrow tips outside cards and the insert control on the curve after dragging", () => {
    const target = { ...origin, x: 160, y: 170 };
    const path = connector(origin, target, 0, 0);
    expect(path.tip).toEqual({ x: 160, y: 138 });
    expect(path.center.x).toBe(80);
    expect(path.center.y).toBeGreaterThan(path.source.y);
    expect(path.center.y).toBeLessThan(path.tip.y);
    const loop = connector(origin, origin, -1, -190);
    expect(loop.source.y).toBeGreaterThan(loop.tip.y);
    expect(loop.tip.x).toBeLessThan(-100);
    expect(loop.center.x).toBe(-190);
  });
});
