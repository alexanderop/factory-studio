import { el, button } from "./dom";
import { branches, title, type Scope } from "./factory";
import { svg } from "./icons";
import type { Parallel } from "./parallel";
import "./routePreview.css";

const palette = ["#62e3bc", "#73bdff", "#ff9dc9", "#ffd27a", "#b8a2ff"];

// Read all authored routes, even when only one branch is on screen.
export function outcomes(scope: Scope, graph: Parallel | undefined, source: string) {
  if (source === "end") return [];
  const order = ["start", ...Object.keys(scope.stages), "end"];
  const colors = new Map<string, string>();
  const routes = branches(source === "start" ? scope.start.to : scope.stages[source].to);
  return routes.map(({ stage, when }, index) => {
    const lane = graph?.lanes.find((l) => l.keys.includes(stage));
    const label = scope.stages[stage]?.displayName ?? title(stage);
    const name = lane && !lane.keys.includes(source) ? lane.label + " · " + label : label;
    const back = order.indexOf(stage) <= order.indexOf(source);
    const exit = graph?.exits.includes(stage);
    const color =
      colors.get(stage) ?? (back ? "#ffbb72" : exit ? "#ff997b" : palette[index % palette.length]);
    colors.set(stage, color);
    return { stage, name, when, back, color, number: index + 1 };
  });
}
type Route = ReturnType<typeof outcomes>[number];

function place(panel: HTMLElement, canvas: HTMLElement, source: HTMLElement, avoid: Element[]) {
  const bounds = canvas.getBoundingClientRect();
  const from = source.getBoundingClientRect();
  const obstacles = avoid.map((element) => element.getBoundingClientRect());
  const wires = [...canvas.querySelectorAll(".outgoing .wire path:first-child")].map((path) =>
    path.getBoundingClientRect(),
  );
  const w = panel.offsetWidth,
    h = panel.offsetHeight;
  const gap = 18;
  const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));
  const top = bounds.top + 10,
    bottom = bounds.bottom - h - 10;
  const left = bounds.left + 10,
    right = bounds.right - w - 10;
  const midX = (from.left + from.right - w) / 2;
  const midY = (from.top + from.bottom - h) / 2;
  const overlap = (x: number, y: number, rect: DOMRect) =>
    Math.max(0, Math.min(x + w, rect.right + 8) - Math.max(x, rect.left - 8)) *
    Math.max(0, Math.min(y + h, rect.bottom + 8) - Math.max(y, rect.top - 8));
  let best = Infinity;
  const rows = [
    midY,
    from.top - h - gap,
    from.bottom + gap,
    top,
    bottom,
    ...obstacles.flatMap((rect) => [rect.bottom + 14, rect.top - h - 14]),
  ];
  for (const x0 of [from.right + gap, from.left - w - gap, left, right, midX]) {
    for (const y0 of rows) {
      const x = clamp(x0, left, right),
        y = clamp(y0, top, bottom);
      // Keep the source under the pointer. Prefer a nearby clear area over a card or label.
      const gapX = Math.max(0, x - from.right, from.left - (x + w));
      const gapY = Math.max(0, y - from.bottom, from.top - (y + h));
      const cost =
        Math.hypot(gapX, gapY) +
        Math.hypot(x - midX, y - midY) * 0.1 +
        100 * overlap(x, y, from) +
        obstacles.reduce((sum, rect) => sum + overlap(x, y, rect), 0) +
        wires.reduce((sum, rect) => sum + overlap(x, y, rect), 0) * 0.01;
      if (cost < best) {
        best = cost;
        panel.style.left = x - bounds.left + "px";
        panel.style.top = y - bounds.top + "px";
      }
    }
  }
}

export function createRoutePreview(
  canvas: HTMLElement,
  scene: HTMLElement,
  follow: (stage: string) => void,
) {
  const panel = el("section", "route-preview");
  panel.hidden = true;
  canvas.append(panel);
  const links = new Map<string, HTMLElement[][]>();
  let current: HTMLElement | undefined;
  let timer: number | undefined;
  let pinned = false;

  function clear() {
    window.clearTimeout(timer);
    pinned = false;
    current = undefined;
    panel.hidden = true;
    scene.classList.remove("tracing");
    for (const item of scene.querySelectorAll(".origin,.destination,.outgoing")) {
      item.classList.remove("origin", "destination", "outgoing", "route-point");
      item.removeAttribute("data-route");
    }
  }
  function reset() {
    clear();
    links.clear();
  }
  function connect(key: string, routeIndex: number, ...parts: HTMLElement[]) {
    const list = links.get(key) ?? [];
    list[routeIndex] = parts;
    links.set(key, list);
  }
  function leave() {
    window.clearTimeout(timer);
    if (!pinned)
      timer = window.setTimeout(() => {
        if (!panel.contains(document.activeElement)) clear();
      }, 240);
  }
  function highlight(route: Route, card: HTMLElement | undefined, parts: HTMLElement[]) {
    if (card) {
      card.classList.add("destination");
      if (!card.dataset.route) card.style.setProperty("--route", route.color);
      card.dataset.route = [card.dataset.route, route.number].filter(Boolean).join(" · ");
    }
    for (const part of parts) {
      part.classList.add("outgoing");
      part.style.setProperty("--route", route.color);
    }
  }
  function show(
    key: string,
    card: HTMLElement,
    routes: Route[],
    cards: Map<string, HTMLElement>,
    pin = false,
  ) {
    window.clearTimeout(timer);
    if (current === card) {
      pinned ||= pin;
      return;
    }
    clear();
    if (!routes.length) return;
    current = card;
    pinned = pin;
    scene.classList.add("tracing");
    card.classList.add("origin");
    const header = el("div", "route-heading");
    const label = card.querySelector(".stage-title")?.textContent ?? title(key);
    header.append(svg("GitBranch"), el("strong", "", "Next from " + label));
    const close = button("Dismiss routes", "X", clear);
    header.append(close);
    panel.setAttribute("aria-label", "Next states from " + label);
    panel.replaceChildren(header);
    const avoid: Element[] = [
      ...canvas.querySelectorAll(
        ".floating,.lane button,.trigger-entry button,.crumb:not(:empty),.route-hint:not([hidden])",
      ),
    ];
    for (const route of routes) {
      const target = cards.get(route.stage);
      if (target) avoid.push(target.closest(".nested-group") ?? target);
      highlight(route, target, links.get(key)?.[route.number - 1] ?? []);
      const row = button(
        "Go to " + route.name,
        null,
        () => {
          clear();
          follow(route.stage);
        },
        "outcome",
      );
      row.style.setProperty("--route", route.color);
      const detail = el("span", "outcome-detail");
      detail.append(el("strong", "", route.name), el("span", "", route.when || "Always"));
      row.setAttribute("aria-description", route.when || "Always");
      row.replaceChildren(
        el("span", "route-number", String(route.number)),
        detail,
        svg(route.back ? "RotateCcw" : route.stage === "end" ? "Flag" : "ArrowRight"),
      );
      if (target) {
        row.onpointerenter = row.onfocus = () => target.classList.add("route-point");
        row.onpointerleave = row.onblur = () => target.classList.remove("route-point");
      }
      panel.append(row);
    }
    panel.hidden = false;
    panel.scrollTop = 0;
    avoid.push(...scene.querySelectorAll(".outgoing .edge-label,.outgoing .route-caption"));
    place(panel, canvas, card.closest<HTMLElement>(".nested-group") ?? card, avoid);
  }
  panel.onpointerenter = () => window.clearTimeout(timer);
  panel.onpointerleave = leave;
  panel.addEventListener("focusin", () => window.clearTimeout(timer));
  panel.addEventListener("focusout", (event) => {
    if (!(event.relatedTarget instanceof Node && panel.contains(event.relatedTarget))) leave();
  });
  function dismiss(event: KeyboardEvent) {
    if (!current || event.key !== "Escape" || document.querySelector("dialog[open]")) return;
    event.stopPropagation();
    if (panel.contains(document.activeElement)) current.focus({ preventScroll: true });
    clear();
  }
  function outside(event: Event) {
    if (current && event.target instanceof Node && !canvas.contains(event.target)) clear();
  }
  document.addEventListener("focusin", outside);
  document.addEventListener("pointerdown", outside, true);
  document.addEventListener("keydown", dismiss, true);
  return {
    connect,
    reset,
    clear,
    leave,
    show,
    focus: () => panel.querySelector<HTMLElement>("button.outcome")?.focus({ preventScroll: true }),
    destroy() {
      document.removeEventListener("keydown", dismiss, true);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("pointerdown", outside, true);
      clear();
    },
  };
}
