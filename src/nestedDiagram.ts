import { illustration, stageArt } from "./art";
import { arrow, connector, ports } from "./connections";
import { button, el } from "./dom";
import { branches, title, type Scope } from "./factory";
import { svg } from "./icons";
import type { Box } from "./parallel";
import "./nestedDiagram.css";
import { triggerButton } from "./triggerView";
import type { Send } from "./model";
import type { TriggerGroup } from "./warp/triggers";

const header = 66;
const gap = 22;
const row = 40;
const terminal = 26;
export function diagramHeight(count: number) {
  return header + (row + gap) * count + gap + terminal * 2 + 22;
}

// A read-only view of the direct children. Opening it gives the child scope
// its own editable canvas, including full condition labels and deeper scopes.
export function nestedDiagram(
  scope: Scope,
  label: string,
  box: Box,
  sources: TriggerGroup[],
  send: Send,
  open: () => void,
) {
  const pins: HTMLElement[] = [];
  const view = button("Explore " + label + " workflow", null, open);
  view.className = "nested-map";
  view.replaceChildren();
  const order = ["start", ...Object.keys(scope.stages), "end"];
  const boxes = new Map<string, Box>();
  let y = header + 3;
  const x = box.w / 2;
  for (const key of order) {
    const s = scope.stages[key];
    const h = s ? row : terminal;
    const w = s ? box.w - 102 : 90;
    boxes.set(key, { x, y: y + h / 2, w, h });
    y += h + gap;
  }
  const offsets = ports(scope, boxes);
  const links = el("span", "nested-links");
  const names: string[] = [];
  const rows = new Map<string, HTMLElement>();
  view.append(links, svg("ArrowUpRight"));
  for (const [i, key] of order.entries()) {
    const s = scope.stages[key];
    const b = boxes.get(key);
    if (!b) continue;
    const name = s?.displayName ?? title(key);
    const item = el("span", s ? "nested-row" : "nested-row endpoint");
    Object.assign(item.style, { width: b.w + "px", height: b.h + "px", top: b.y + "px" });
    if (s) {
      names.push(name);
      item.append(
        illustration(stageArt(key, s["x-studio-icon"], !!s.stages || !!s.extends)),
        el("strong", "", name),
      );
      const inputs = sources.filter((source) => source.stage === key);
      if (inputs.length) item.style.paddingRight = 10 + inputs.length * 28 + "px";
      inputs.forEach((source, index) => {
        const { wrap, control } = triggerButton(source, item, send);
        control.style.left = b.x + b.w / 2 - 18 - index * 28 + "px";
        control.style.top = b.y + "px";
        pins.push(wrap);
      });
      if (s.gates) item.append(svg("LockKeyhole"));
      if (s.stages || s.extends) item.append(svg("Layers"));
      item.append(el("span", "nested-owner", s.worker ?? s.extends));
    } else item.append(svg(key === "start" ? "Play" : "Flag"), name);
    view.append(item);
    rows.set(key, item);
    if (key === "end") continue;
    const routes = branches(s ? s.to : scope.start.to);
    const outgoing: SVGElement[] = [];
    item.title = routes
      .map(
        ({ stage, when }) =>
          (when || "Always") + " → " + (scope.stages[stage]?.displayName ?? title(stage)),
      )
      .join("\n");
    item.onpointerenter = () => {
      item.classList.add("inside-source");
      for (const { stage } of routes) rows.get(stage)?.classList.add("inside-target");
      for (const edge of outgoing) edge.classList.add("inside-link");
    };
    item.onpointerleave = () => {
      item.classList.remove("inside-source");
      for (const { stage } of routes) rows.get(stage)?.classList.remove("inside-target");
      for (const edge of outgoing) edge.classList.remove("inside-link");
    };
    routes.forEach(({ stage }, idx) => {
      const to = boxes.get(stage);
      if (!to) return;
      const j = order.indexOf(stage);
      const side = j === i + 1 ? 0 : j <= i ? -1 : 1;
      const rail = side < 0 ? 17 + (i % 3) * 8 : box.w - 17 - (i % 3) * 8;
      const route = connector(b, to, side, rail, offsets.get(key)?.[idx]);
      const { wire } = arrow(route);
      if (side < 0) wire.classList.add("loop");
      if (side > 0) wire.classList.add("shortcut");
      outgoing.push(wire);
      links.append(wire);
    });
  }
  view.setAttribute("aria-description", "Nested stages · " + names.join(", "));
  return { view, pins };
}
export const nestedHeader = header;
