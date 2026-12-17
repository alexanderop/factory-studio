import { branches, type Scope } from "./factory";
import { routeKind, type Parallel, type Box, type Point } from "./parallel";

export type Connector = {
  source: Point;
  tip: Point;
  center: Point;
  angle: number;
  d: string;
};

// Reserve separate ports for incident edges on each face. Sort by the
// opposite endpoint so paths fan out in the same order as their targets.
export function ports(scope: Scope, boxes: Map<string, Box>, graph?: Parallel) {
  const faces = new Map<string, { position: number; move: (offset: number) => void }[]>();
  const offsets = new Map<string, { start: number; end: number }[]>();
  const order = ["start", ...Object.keys(scope.stages), "end"];
  function place(key: string, position: number, move: (n: number) => void) {
    const group = faces.get(key) ?? [];
    group.push({ position, move });
    faces.set(key, group);
  }
  for (const [i, key] of order.entries()) {
    const box = boxes.get(key);
    if (!box || key === "end") continue;
    const routes = branches(key === "start" ? scope.start.to : scope.stages[key].to);
    offsets.set(
      key,
      routes.map(({ stage }, index) => {
        const pair = { start: 0, end: 0 };
        const target = boxes.get(stage);
        if (!target) return pair;
        const j = order.indexOf(stage);
        const kind = graph && routeKind(graph, key, stage, index, scope);
        if (kind === "alternate" || kind === "return") return pair;
        if (graph || j === i + 1) {
          place("bottom:" + key, target.x, (n) => (pair.start = n));
          place("top:" + stage, box.x, (n) => (pair.end = n));
        } else {
          const face = j <= i ? "left:" : "right:";
          place(face + key, target.y, (n) => (pair.start = n));
          place(face + stage, box.y, (n) => (pair.end = n));
        }
        return pair;
      }),
    );
  }
  for (const [face, group] of faces) {
    const vertical = face.startsWith("left:") || face.startsWith("right:");
    const box = boxes.get(face.slice(face.indexOf(":") + 1));
    if (!box) continue;
    const space = vertical ? Math.min(box.h - 26, 48) : box.w - 36;
    const gap = Math.min(vertical ? 14 : 34, space / Math.max(1, group.length - 1));
    group
      .sort((a, b) => a.position - b.position)
      .forEach(({ move }, i) => move((i - (group.length - 1) / 2) * gap));
  }
  return offsets;
}

export function connector(
  from: Box,
  to: Box,
  side: number,
  rail: number,
  port = { start: 0, end: 0 },
  kind?: "fork" | "merge" | "main" | "trace",
): Connector {
  const top = from.y + from.h / 2;
  const bottom = to.y - to.h / 2 - 2;
  if (!side && bottom > top + 6) {
    const x = from.x + port.start,
      u = to.x + port.end;
    // Leave the last stretch vertical so even a wide fork enters squarely.
    const end = bottom - Math.min(7, (bottom - top) * 0.22);
    const bend = kind === "fork" ? Math.min(top + 24, end) : end;
    const dy = (bend - top) * 0.58;
    const d = `M${x} ${top} C${x} ${top + dy} ${u} ${bend - dy} ${u} ${bend} V${bottom}`;
    const center =
      kind === "fork" ? { x: u, y: bottom - 9 } : { x: (x + u) / 2, y: (top + bend) / 2 };
    return { source: { x, y: top + 1.6 }, tip: { x: u, y: bottom }, angle: 0, d, center };
  }

  side ||= 1;
  const x = from.x + (side * from.w) / 2;
  const u = to.x + side * (to.w / 2 + 2);
  const y = from.y + (from === to ? 15 : port.start);
  const v = to.y + (from === to ? -15 : port.end);
  const sign = v < y ? -1 : 1;
  const below = kind === "trace" && Math.abs(rail - from.x) <= from.w / 2;
  const r = Math.min(
    25,
    Math.abs(v - y) * 0.44,
    Math.abs(rail - u) * 0.7,
    Math.abs(rail - x) * 0.85,
  );
  const source = below ? { x: rail, y: top } : { x: x + side * 1.6, y };
  let d = `M${source.x} ${source.y}`;
  if (!below) d += ` H${rail - side * r} Q${rail} ${y} ${rail} ${y + sign * r}`;
  d += ` V${v - sign * r} Q${rail} ${v} ${rail - side * r} ${v} H${u}`;
  return { source, tip: { x: u, y: v }, angle: 90 * side, d, center: { x: rail, y: (y + v) / 2 } };
}

const ns = "http://www.w3.org/2000/svg";
export function arrow({ source, tip, d, angle }: Connector) {
  const wire = document.createElementNS(ns, "svg");
  const path = document.createElementNS(ns, "path");
  const head = document.createElementNS(ns, "path");
  const dot = document.createElementNS(ns, "circle");
  path.setAttribute("d", d);
  head.setAttribute("d", "M-4.4 -9 L0 0 L4.4 -9 Z");
  head.setAttribute("transform", "translate(" + tip.x + " " + tip.y + ") rotate(" + angle + ")");
  dot.setAttribute("cx", String(source.x));
  dot.setAttribute("cy", String(source.y));
  dot.setAttribute("r", "3.6");
  wire.classList.add("wire");
  wire.setAttribute("aria-hidden", "true");
  wire.append(path, head, dot);
  return { wire, path };
}
