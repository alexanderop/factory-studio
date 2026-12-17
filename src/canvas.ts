import "./parallel.css";
import { drawTriggers, triggerHeight, triggerPitch } from "./triggerView";
import { filesFor, triggerGroups, type TriggerGroup } from "./warp/triggers";
import { arrow, connector, ports } from "./connections";
import { Schema } from "effect";
import { positionKey, positionStage, resetPositions } from "./edits";
import { illustration, stageArt } from "./art";
import { button, el } from "./dom";
import { nestedDiagram, diagramHeight, nestedHeader } from "./nestedDiagram";
import { branches, nestedScope, scopeAt, title, validate, type Scope } from "./factory";
import { svg } from "./icons";
import { Msg, type Model, type Send } from "./model";
import {
  laneGeometry,
  parallelLayout,
  routeKind,
  type Lane,
  type Box,
  type Point,
  type Parallel,
} from "./parallel";
import { drawColumns, routeBadge } from "./parallelView";
import { createRoutePreview, outcomes } from "./routePreview";
import { openInspector } from "./inspector";

const offset = Schema.Struct({ x: Schema.Finite, y: Schema.Finite });
const isOffset = Schema.is(offset);

const center = (node: HTMLElement, x: number, y: number) => {
  node.style.left = x + "px";
  node.style.top = y + "px";
};
function drawEdge(
  layer: HTMLElement,
  from: Box,
  to: Box,
  side: number,
  label: string,
  lane: number,
  rail: number,
  active: boolean,
  insert: () => void,
  description: string,
  port: { start: number; end: number } | undefined,
  kind?: "fork" | "merge" | "main" | "trace",
) {
  if (!side && to.y - from.y <= (from.h + to.h) / 2 + 8) side = 1;
  const narrow = rail < 150;
  const extent = Math.max(side * from.x + from.w / 2, side * to.x + to.w / 2, rail);
  const xRail =
    kind === "trace" ? rail : side * (extent + (narrow ? 82 : 116) + lane * (narrow ? 12 : 22));
  const route = connector(from, to, side, xRail, port, kind);
  const { x, y } = route.center;
  const { wire, path } = arrow(route);
  if (side < 0) wire.classList.add("loop");
  if (active) wire.classList.add("live");

  const group = el("div", "connection");
  if (side) group.classList.add("side");
  if (kind === "trace") {
    group.classList.add("trace-only");
    group.append(wire);
    layer.append(group);
    return group;
  }
  const hit = path.cloneNode();
  if (hit instanceof SVGElement) {
    hit.classList.add("hit");
    wire.append(hit);
  }
  group.append(wire);
  const add = button(description, "Plus", insert);
  add.classList.add("insert");
  if (label) add.title = label + " · " + description;
  center(add, x, y);
  group.append(add);
  layer.append(group);
  if (kind && label) {
    group.dataset.hint = label;
    add.setAttribute("aria-description", label);
    if (kind === "main" && from.x === to.x) {
      const caption = el("span", "route-caption", label);
      center(caption, x + 10, y);
      group.append(caption);
    }
  } else if (label) {
    const pill = el(
      "span",
      "edge-label" + (side < 0 ? " loop" : "") + (active ? " live" : ""),
      label,
    );
    pill.title = label;
    if (side) group.dataset.hint = label;
    add.setAttribute("aria-description", label);
    if (!side) {
      // Keep the entire forward curve visible, including the insertion point.
      pill.classList.add("beside");
      center(pill, Math.max(route.source.x, route.tip.x) + 16, y + 3);
    } else center(pill, x, y);
    group.append(pill);
  }
  return group;
}

export function createCanvas(node: HTMLElement, send: Send) {
  const scene = el("div", "scene"),
    columns = el("div", "columns"),
    badges = el("div", "badges"),
    edges = el("div", "edges"),
    nodes = el("div", "nodes");
  const triggers = el("div", "trigger-layer");
  let sources: TriggerGroup[] = [];
  let bundle: ReturnType<typeof filesFor> | undefined;
  scene.append(columns, edges, nodes, badges, triggers);
  const hint = el("div", "route-hint");
  hint.hidden = true;
  function showHint(target: Element | null) {
    const anchor = target?.closest<HTMLElement>("[data-hint]");
    hint.hidden = !anchor;
    if (!anchor) return;
    hint.textContent = anchor.dataset.hint ?? "";
    const trigger = anchor.querySelector(".insert");
    const rect = (
      trigger?.getClientRects().length ? trigger : (anchor.querySelector("path") ?? anchor)
    ).getBoundingClientRect();
    const area = node.getBoundingClientRect();
    center(
      hint,
      Math.max(
        8,
        Math.min(
          area.width - hint.offsetWidth - 8,
          rect.left - area.left + (rect.width - hint.offsetWidth) / 2,
        ),
      ),
      rect.top - area.top > hint.offsetHeight + 12
        ? rect.top - area.top - hint.offsetHeight - 8
        : rect.bottom - area.top + 8,
    );
  }
  const hintFor = (e: Event) => showHint(e.target instanceof Element ? e.target : null);
  scene.onpointerover = hintFor;
  scene.addEventListener("focusin", hintFor);
  scene.onpointerleave = () => showHint(null);
  scene.addEventListener("focusout", () => showHint(null));
  const select = button("Select", "MousePointer2", () => setMode("select")),
    explore = button("Explore routes", "GitBranch", () =>
      setMode(exploring ? "select" : "explore"),
    ),
    hand = button("Pan", "Hand", () => setMode("pan"));
  const tools = el("div", "floating modes");
  tools.append(select, hand, explore);
  const zoom = el("div", "floating zoom");
  const percent = button(
    "Reset zoom",
    null,
    () => {
      scale = 1;
      apply();
    },
    "percent",
  );
  zoom.append(
    button("Zoom out", "Minus", () => scaleBy(0.85)),
    percent,
    button("Zoom in", "Plus", () => scaleBy(1 / 0.85)),
    el("span", "divider"),
    button("Fit to view", "Scan", () => layout()),
  );
  const reset = button("Reset layout", "ListRestart", () => {
    if (!model.run && validate(model.text).data)
      send(Msg.Edit({ text: resetPositions(model.text, path, [...positions.keys()]) }));
  });
  tools.append(reset);
  const crumb = el("div", "crumb");
  node.append(scene, tools, zoom, crumb, hint);
  let graph: Parallel | undefined;
  let focused: string | undefined;
  let overview = false;
  function focusLane(lane?: Lane) {
    focused = lane?.keys[0];
    overview = !lane;
    layout();
    const header = columns.querySelector<HTMLElement>(".lane-title");
    header?.focus({ preventScroll: true });
    if (!header?.matches(":focus-visible")) hint.hidden = true;
  }
  let pan = { x: 0, y: 0 },
    scale = 1,
    handMode = false,
    exploring = false;
  const origins = new Map<string, Point>(),
    positions = new Map<string, Point>(),
    boxes = new Map<string, Box>();
  let model: Model,
    scope: Scope | undefined,
    path: readonly string[] = [],
    order: string[] = [];
  const cards = new Map<string, HTMLElement>();
  const expanded = new Set<string>();
  let lastRequest = 0;
  const preview = createRoutePreview(node, scene, follow);
  function setMode(mode: "select" | "pan" | "explore") {
    preview.clear();
    handMode = mode === "pan";
    exploring = mode === "explore";
    node.classList.toggle("pan", handMode);

    for (const [control, active] of [
      [select, mode === "select"],
      [hand, handMode],
      [explore, exploring],
    ] as const) {
      control.classList.toggle("chosen", active);
      control.setAttribute("aria-pressed", String(active));
    }
  }
  setMode("select");
  function follow(key: string) {
    if (!cards.has(key) && graph) {
      focused = graph.lanes.find((lane) => lane.keys.includes(key))?.keys[0];
      overview = true;
      layout();
    }
    const card = cards.get(key);
    if (!card || !scope) return;
    const rect = card.getBoundingClientRect();
    const area = node.getBoundingClientRect();
    if (
      rect.left < area.left ||
      rect.top < area.top ||
      rect.right > area.right ||
      rect.bottom > area.bottom
    ) {
      pan.x += (area.left + area.right - rect.left - rect.right) / 2;
      pan.y += (area.top + area.bottom - rect.top - rect.bottom) / 2;
      apply();
    }
    card.focus({ preventScroll: true });
    preview.show(key, card, outcomes(scope, graph, key), cards, true);
    if (key === "end") card.classList.add("arrived");
  }
  function apply() {
    preview.clear();
    hint.hidden = true;
    scene.style.transform = "translate(" + pan.x + "px," + pan.y + "px) scale(" + scale + ")";
    node.style.backgroundPosition = pan.x + "px " + pan.y + "px";
    percent.textContent = Math.round(scale * 100) + "%";
  }
  function scaleBy(factor: number) {
    scale = Math.max(0.08, Math.min(2.5, scale * factor));
    apply();
  }
  // Separate overlapping side routes. Use the same rail again after its last target.
  function lanes() {
    const occupied: number[][] = [[], []];
    const routes: number[] = [];
    if (scope)
      for (const [i, name] of order.entries()) {
        if (name === "end") continue;
        for (const edge of branches(name === "start" ? scope.start.to : scope.stages[name].to)) {
          const j = order.indexOf(edge.stage);
          if (j === i + 1) {
            routes.push(0);
            continue;
          }
          const bank = occupied[j <= i ? 0 : 1];
          const start = Math.min(i, j),
            end = Math.max(i, j);
          const free = bank.findIndex((stop) => stop < start);
          const lane = free < 0 ? bank.length : free;
          bank[lane] = end;
          routes.push(lane);
        }
      }
    return routes;
  }
  function redraw() {
    edges.replaceChildren();
    badges.replaceChildren();
    hint.hidden = true;
    preview.reset();
    const current = scope;
    drawTriggers(triggers, sources, boxes, cards, send, model.text !== model.visible);
    for (const pin of nodes.querySelectorAll<HTMLButtonElement>(".stage-trigger"))
      pin.disabled = model.text !== model.visible;
    if (!current) return;
    const offsets = ports(current, boxes, graph);
    for (const card of cards.values()) card.classList.remove("edge-source", "edge-target");
    const visited = model.run?.history.filter((k) => order.includes(k)) ?? [];
    const last = visited.at(-1);
    const layout = graph ? [] : lanes();
    const exitGutter = graph
      ? Math.max(...[...boxes.values()].map((box) => box.x + box.w / 2)) + 11
      : 0;
    const rail = node.clientWidth < 600 ? 129 : 168;
    edges.classList.toggle(
      "dense",
      layout.some((n) => n > 1),
    );
    let index = 0;
    order.slice(0, -1).forEach((name, i) => {
      const from = boxes.get(name);

      const routes = branches(name === "start" ? current.start.to : current.stages[name].to);
      routes.forEach(({ stage, when }, routeIndex) => {
        // Inspector indices always refer to YAML order, including hidden lanes.
        const at = index++;
        const to = boxes.get(stage);
        if (!from || !to) return;
        const live = name === last && model.run?.node === stage;
        const insert = () => {
          if (!model.run && !handMode && validate(model.text).data)
            openInspector(model.text, path, scope, "", send, at);
        };
        const kind = graph && routeKind(graph, name, stage, routeIndex, current);
        if (kind === "return" || kind === "alternate") {
          if (!graph) return;
          const badge = routeBadge(
            badges,
            graph,
            current,
            from,
            name,
            stage,
            when,
            kind === "return",
            live,
            insert,
          );
          // Run shortcuts beside their lane. Shared exits use the outer gutter.
          const side = kind === "return" ? -1 : 1;
          const exit = graph.exits.includes(stage) || stage === "end";
          const gutter = exit ? exitGutter : to.x + side * (to.w / 2 + 21);
          const trace = drawEdge(
            edges,
            from,
            to,
            side,
            "",
            0,
            gutter,
            false,
            insert,
            "",
            undefined,
            "trace",
          );
          preview.connect(name, routeIndex, badge, trace);
          const source = cards.get(name);
          const target = cards.get(stage);
          badge.onpointerenter = badge.onfocus = () => {
            if (source && !handMode && !exploring && !drag)
              preview.show(name, source, outcomes(current, graph, name), cards);
            target?.classList.add("route-point");
          };
          badge.onpointerleave = badge.onblur = () => {
            target?.classList.remove("route-point");
            preview.leave();
          };
          return;
        }
        const j = order.indexOf(stage);
        const side = graph ? 0 : j <= i ? -1 : j === i + 1 ? 0 : 1;
        const group = drawEdge(
          edges,
          from,
          to,
          side,
          when,
          layout[at] ?? 0,
          rail,
          live,
          insert,
          "Insert stage between " + title(name) + " and " + title(stage),
          offsets.get(name)?.[routeIndex],
          kind,
        );
        group.dataset.from = name;
        group.dataset.to = stage;
        const mark = (on: boolean) => {
          if (on && (handMode || drag)) return;
          cards.get(name)?.classList.toggle("edge-source", on);
          cards.get(stage)?.classList.toggle("edge-target", on);
        };
        group.onpointerenter = () => mark(true);
        group.addEventListener("focusin", () => mark(true));
        group.onpointerleave = () => mark(false);
        group.addEventListener("focusout", () => mark(false));
        preview.connect(name, routeIndex, group);
      });
    });
  }
  function edit(name: string) {
    preview.clear();
    if (model.run || !validate(model.text).data) return;
    send(Msg.Line({ line: validate(model.text).lines.get(name) ?? 0, reveal: false }));
    openInspector(model.text, path, scope, name, send);
  }
  function render() {
    nodes.replaceChildren();
    cards.clear();
    if (!scope) {
      redraw();
      const blank = el("div", "empty");
      blank.append(
        svg("Workflow"),
        el("strong", "", "No blueprint yet"),
        el("p", "", "Add a stage to define how work moves through this factory."),
        button("Add first stage", "Plus", () => edit(""), "primary"),
      );
      nodes.append(blank);
      return;
    }
    for (const name of order) {
      const box = boxes.get(name);
      if (!box) continue;
      const s = scope.stages[name];
      const label = s?.displayName ?? title(name);
      const card = el("button", s ? "stage" : "terminal " + name);
      center(card, box.x, box.y);
      card.dataset.node = name;
      const routes = outcomes(scope, graph, name);
      const show = (pin = false) => {
        if (!handMode && !drag) preview.show(name, card, routes, cards, pin);
      };
      if (routes.length) {
        card.setAttribute(
          "aria-description",
          routes.map((r) => (r.when || "Always") + " → " + r.name).join(". ") +
            ". Right arrow to explore.",
        );
        card.onkeydown = (event) => {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            show();
            preview.focus();
          }
        };
      }
      // Replacing a diagram under a stationary cursor also fires pointerenter.
      // Wait for real pointer movement before covering any part of the new graph.
      card.onpointermove = (event) => {
        if (event.pointerType !== "touch" && !exploring && !event.buttons) show();
      };
      card.onfocus = () => {
        if (card.matches(":focus-visible")) show();
      };
      card.onpointerleave = preview.leave;
      card.onblur = () => {
        card.classList.remove("arrived");
        preview.leave();
      };
      card.style.width = box.w + "px";
      card.style.height = box.h + "px";
      const lane = graph?.lanes.find((l) => l.keys.includes(name));
      card.setAttribute(
        "aria-label",
        s ? "Edit " + label + (lane ? " · " + lane.label : "") : label,
      );
      if (model.run) card.setAttribute("aria-disabled", "true");
      if (s) {
        const text = el("span", "stage-info");
        const worker = el("span", "worker");
        worker.append(svg(s.extends ? "Layers" : "Bot"), el("span", "", s.extends ?? s.worker));
        if (s.extends) card.classList.add("imported");
        const heading = el("span", "stage-title", label);
        text.append(heading, worker);
        card.append(
          illustration(stageArt(name, s["x-studio-icon"], !!s.stages || !!s.extends)),
          text,
        );
        if (s.gates) {
          const gate = el("span", "gate");
          gate.append(svg("LockKeyhole"), "Human gate");
          card.append(gate);
        }
        if (s.stages) {
          const count = Object.keys(s.stages).length;
          const badge = el("span", "nested-count");
          badge.append(
            svg("Layers"),
            String(count) + (graph ? "" : count === 1 ? " nested stage" : " nested stages"),
          );
          card.append(badge);
        }
        if (model.run?.history.includes(name) && model.run.node !== name)
          card.append(svg("CircleCheck"));
        else if (routes.length > 1 && !graph) {
          const count = el("span", "fork-count");
          count.append(svg("GitBranch"), String(routes.length));
          card.append(count);
        } else if (!s.stages) card.append(svg("Ellipsis"));
      } else {
        card.append(svg(name === "start" ? "Play" : "Flag"), label);
        if (name === "start" && !graph) {
          const owner = el("span", "orchestrator", scope.worker);
          owner.title = "Orchestrated by " + scope.worker;
          card.append(owner);
          card.setAttribute(
            "aria-description",
            owner.title + ". " + (card.getAttribute("aria-description") ?? ""),
          );
        }
        if (name === "end") {
          card.setAttribute("aria-disabled", "true");
          card.tabIndex = -1;
        }
      }
      if (model.run?.node === name) card.classList.add("active");
      else if (model.run?.history.includes(name)) card.classList.add("done");
      card.onclick = (event) => {
        if (handMode || name === "end" || (event.detail && moved)) return;
        if (exploring || model.run) show(true);
        else edit(name);
      };
      const inside = s && expanded.has(name) && nestedScope(s);
      if (inside) {
        const group = el("div", "nested-group");
        center(group, box.x, box.y);
        group.style.width = box.w + "px";
        group.style.height = box.h + "px";
        card.style.removeProperty("left");
        card.style.removeProperty("top");
        card.style.height = nestedHeader + "px";
        const { view: map, pins } = nestedDiagram(inside, label, box, sources, send, () => {
          if (!model.run && !handMode && validate(model.text).data) {
            preview.clear();
            send(Msg.OpenScope({ scope: [...path, name] }));
          }
        });
        map.disabled = !!model.run || model.text !== model.visible;
        group.append(card, map, ...pins);
        nodes.append(group);
      } else nodes.append(card);
      cards.set(name, card);
    }
    redraw();
    // Badges are independent buttons, never nested inside a stage button.
    for (const group of badges.querySelectorAll<HTMLElement>(".route-badges")) {
      const card = cards.get(group.dataset.from ?? "");
      if (card) card.style.paddingRight = group.offsetWidth + 15 + "px";
    }
  }
  function layout() {
    if (!model || !node.clientWidth) return;
    const height = node.clientHeight;
    const n = order.length - 2;
    const sourceCount = sources.filter((g) => g.stage === "start").length;
    const intake = sourceCount ? triggerHeight : 0;
    const narrow = node.clientWidth < 600;
    node.classList.toggle("narrow", narrow);
    expanded.clear();
    columns.replaceChildren();
    node.classList.toggle("parallel", !!graph);
    if (graph && scope) {
      let lane = graph.lanes.find((l) => l.keys[0] === focused);
      if (!lane && !overview && node.clientWidth < graph.lanes.length * 216) lane = graph.lanes[0];
      if (lane && model.run) {
        const run = model.run;
        const active = graph.lanes.find((l) => l.keys.includes(run.node));
        lane = active ?? lane;
      }
      const geometry = laneGeometry(graph, lane);
      drawColumns(columns, graph, geometry, focusLane);
      boxes.clear();
      origins.clear();
      for (const [key, box] of geometry.boxes) {
        const delta = positions.get(key) ?? { x: 0, y: 0 };
        origins.set(key, { x: box.x, y: box.y });
        boxes.set(key, { ...box, x: box.x + delta.x, y: box.y + delta.y });
      }
      const compact = narrow && !model.run;
      const reserve = compact ? 88 : 40;
      scale = Math.min(
        1.12,
        (node.clientWidth - 24) / Math.max(geometry.width, sourceCount * triggerPitch),
        Math.max(0.12, (height - reserve) / (geometry.height + intake)),
      );
      pan = { x: 0, y: (compact ? -24 : -6) + (intake * scale) / 2 };
      apply();
      render();
      return;
    }
    const reserve = narrow ? 110 : 52;
    const room = height - reserve;
    const hStage = Math.max(66, Math.min(78, (room - intake - 76 - (n + 1) * 45) / n));
    const wStage = narrow ? 258 : 336;
    const gaps = order.slice(0, -1).map((key, i) => {
      const to = key === "start" ? scope?.start.to : scope?.stages[key].to;
      return Array.isArray(to) && to.some((e) => e.stage === order[i + 1]) ? 50 : 30;
    });
    let remainingChildren = Math.max(0, 10 - n);
    const heights = order.map((key) => {
      const stage = scope?.stages[key];
      if (!stage) return 38;
      const count = Object.keys(stage.stages ?? {}).length;
      if (count && count <= 6 && count <= remainingChildren && n <= 6) {
        remainingChildren -= count;
        expanded.add(key);
        return diagramHeight(count);
      }
      return hStage;
    });
    const minTotal = intake + heights.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0);
    const padding = Math.max(0, Math.min(27, (room - minTotal) / (n + 1)));
    const total = minTotal + padding * (n + 1);
    const branched =
      scope &&
      (Array.isArray(scope.start.to) ||
        Object.values(scope.stages).some((s) => Array.isArray(s.to)));
    const laneCount = lanes().reduce((max, n) => Math.max(max, n), 0);
    const width = branched
      ? (narrow ? 580 + 24 * laneCount : 780 + 44 * laneCount) +
        (expanded.size ? (narrow ? 32 : 78) : 0)
      : wStage + (expanded.size ? (narrow ? 54 : 118) : 55);
    scale = scope
      ? Math.min(
          1.08,
          Math.max(0.22, room / total),
          node.clientWidth / Math.max(width, sourceCount * triggerPitch + 16),
        )
      : 1;
    pan = { x: 0, y: narrow ? -21 : 0 };
    boxes.clear();
    origins.clear();
    let y = -total / 2 + intake;
    // A skipped stage sits to the left of the direct path. Keep chains aligned.
    const skipped = new Set<string>();
    if (scope)
      for (const [i, key] of order.slice(0, -1).entries()) {
        const choices = branches(key === "start" ? scope.start.to : scope.stages[key].to);
        if (choices.length < 2) continue;
        const next = choices
          .map(({ stage }) => order.indexOf(stage))
          .filter((j) => j > i + 1 && j < order.length - 1);
        if (next.length && choices.some(({ stage }) => stage === order[i + 1]))
          for (const id of order.slice(i + 1, Math.min(...next))) skipped.add(id);
      }
    for (const [i, key] of order.entries()) {
      const term = key === "start" || key === "end";
      const h = heights[i],
        w =
          key === "start"
            ? Math.min(wStage, 116 + (scope?.worker.length ?? 0) * 8)
            : term
              ? 110
              : expanded.has(key)
                ? wStage + (narrow ? 32 : 78)
                : wStage;
      const delta = positions.get(key) ?? { x: 0, y: 0 };
      const origin = { x: skipped.has(key) ? (narrow ? -46 : -86) : 0, y: y + h / 2 };
      origins.set(key, origin);
      boxes.set(key, { w, h, x: origin.x + delta.x, y: origin.y + delta.y });
      y += h + (gaps[i] ?? 0) + padding;
    }
    apply();
    render();
  }
  let moved = false;
  let drag: { key?: string; start: Point; origin: Point; card: HTMLElement | null } | undefined;
  node.onpointerdown = (e) => {
    moved = false;
    if (e.target instanceof Element && e.target.closest(".route-preview")) return;
    preview.clear();
    if (
      e.button > 1 ||
      !(e.target instanceof Element) ||
      e.target.closest(".floating,.crumb,.empty,.connection,.lane button,.route-badge") ||
      (!handMode && e.target.closest(".nested-map,.trigger-entry"))
    )
      return;
    const card = handMode || e.button === 1 ? null : e.target.closest<HTMLElement>(".stage");
    if (!handMode && e.target.closest(".terminal")) return;
    if (exploring && card) return;
    const key = card?.dataset.node;
    const origin = key ? boxes.get(key) : pan;
    if (!origin) return;
    drag = {
      ...(key ? { key } : {}),
      card,
      origin: { ...origin },
      start: { x: e.clientX, y: e.clientY },
    };
    (card ?? node).setPointerCapture(e.pointerId);
  };
  node.onpointermove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.start.x,
      dy = e.clientY - drag.start.y;
    if (!moved && Math.hypot(dx, dy) < 4) return;
    moved = true;
    if (drag.card && drag.key) {
      const pos = { x: drag.origin.x + dx / scale, y: drag.origin.y + dy / scale };
      Object.assign(boxes.get(drag.key) ?? {}, pos);
      center(drag.card.closest<HTMLElement>(".nested-group") ?? drag.card, pos.x, pos.y);
      redraw();
    } else {
      pan = { x: drag.origin.x + dx, y: drag.origin.y + dy };
      apply();
    }
  };
  node.onpointerup = () => {
    const key = drag?.key;
    drag = undefined;
    if (!moved || !key) return;
    const origin = origins.get(key),
      box = boxes.get(key);
    if (origin && box && !model.run && validate(model.text).data) {
      const text = positionStage(model.text, path, key, {
        x: box.x - origin.x,
        y: box.y - origin.y,
      });
      if (validate(text).data) send(Msg.Edit({ text }));
    } else layout();
  };
  node.onpointercancel = () => {
    drag = undefined;
    layout();
  };
  node.onwheel = (e) => {
    if (e.target instanceof Element && e.target.closest(".route-preview")) return;
    e.preventDefault();
    const stack = e.target instanceof Element && e.target.closest(".route-badges");
    if (stack && stack.scrollHeight > stack.clientHeight) stack.scrollTop += e.deltaY;
    else if (e.ctrlKey || e.metaKey) scaleBy(Math.exp(-e.deltaY * 0.01));
    else {
      pan.x -= e.deltaX;
      pan.y -= e.deltaY;
      apply();
    }
  };
  const observer = new ResizeObserver(layout);
  observer.observe(node);
  return {
    update: (m: Model) => {
      const old = model;
      model = m;
      const data = validate(m.visible).data;
      if (!data) return;
      const nextPath = m.run?.path ?? m.scope;
      const changed = JSON.stringify(nextPath) !== JSON.stringify(path);
      path = nextPath;
      const files = filesFor(data);
      const bundleChanged = bundle !== files;
      if (bundleChanged || changed) {
        bundle = files;
        sources = triggerGroups(files).filter(
          (group) => group.stage !== "start" || path.length === 0,
        );
      }
      const previousScope = scope;
      scope = scopeAt(data, path);
      const keys = scope ? ["start", ...Object.keys(scope.stages), "end"] : [];
      const previousGraph = graph;
      if (!old || old.visible !== m.visible || changed) graph = scope && parallelLayout(scope);
      const shape = (view?: Scope) =>
        view && [
          view.worker,
          view.start.to,
          ...Object.values(view.stages).map((s) => [s.to, Object.keys(s.stages ?? {}).length]),
        ];
      const structureChanged =
        bundleChanged ||
        JSON.stringify(previousGraph) !== JSON.stringify(graph) ||
        (previousScope !== scope &&
          !graph &&
          JSON.stringify(shape(previousScope)) !== JSON.stringify(shape(scope)));
      if (changed || !graph?.lanes.some((l) => l.keys[0] === focused)) focused = undefined;
      if (changed || structureChanged) overview = false;
      const before = JSON.stringify([...positions]);
      positions.clear();
      if (scope)
        for (const [key, stage] of Object.entries(scope.stages)) {
          const pos = stage[positionKey];
          if (isOffset(pos)) positions.set(key, pos);
        }
      reset.hidden = !positions.size || !!m.run;
      node.classList.toggle("readonly", !!m.run || m.text !== m.visible);
      if (
        changed ||
        structureChanged ||
        (graph &&
          old?.run?.node !== m.run?.node &&
          (!boxes.has(m.run?.node ?? "start") || !m.run)) ||
        JSON.stringify(order) !== JSON.stringify(keys) ||
        !old ||
        before !== JSON.stringify([...positions])
      ) {
        const preserve =
          old &&
          !changed &&
          !structureChanged &&
          JSON.stringify(keys) === JSON.stringify(order) &&
          positions.size > 0;
        const view = { pan, scale };
        order = keys;
        layout();
        if (preserve) {
          pan = view.pan;
          scale = view.scale;
          apply();
        }
      } else if (
        old.visible !== m.visible ||
        old.run !== m.run ||
        (old.text === old.visible) !== (m.text === m.visible)
      )
        render();
      crumb.replaceChildren();
      if (path.length)
        crumb.append(
          button(
            "Root",
            "Layers",
            () => {
              if (!m.run) send(Msg.OpenScope({ scope: [] }));
            },
            "secondary",
          ),
          el("span", "", path.join(" / ")),
        );
      if (m.addRequest !== lastRequest) {
        lastRequest = m.addRequest;
        openInspector(m.text, path, scope, "", send);
      }
    },
    destroy: () => {
      observer.disconnect();
      preview.destroy();
    },
  };
}
