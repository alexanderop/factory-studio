import "./parallel.css";
import { Schema } from "effect";
import { positionKey, positionStage, resetPositions } from "./edits";
import { illustration, stageArt } from "./art";
import { button, el } from "./dom";
import { branches, scopeAt, title, validate, type Scope } from "./factory";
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
import { openInspector } from "./inspector";

const offset = Schema.Struct({ x: Schema.Finite, y: Schema.Finite });
const isOffset = Schema.is(offset);

const center = (node: HTMLElement, x: number, y: number) => {
  node.style.left = x + "px";
  node.style.top = y + "px";
};
function rounded(points: Point[]) {
  let d = "M" + points[0].x + " " + points[0].y;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i],
      a = points[i - 1],
      b = points[i + 1];
    function near(q: Point) {
      const f = Math.min(0.5, 16 / (Math.hypot(q.x - p.x, q.y - p.y) || 1));
      return p.x + (q.x - p.x) * f + " " + (p.y + (q.y - p.y) * f);
    }
    d += " L" + near(a) + " Q" + p.x + " " + p.y + " " + near(b);
  }
  const end = points[points.length - 1];
  return d + " L" + end.x + " " + end.y;
}
const ns = "http://www.w3.org/2000/svg";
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
  kind?: "fork" | "merge" | "main",
) {
  const wire = document.createElementNS(ns, "svg");
  const path = document.createElementNS(ns, "path");
  const head = document.createElementNS(ns, "path");
  const dot = document.createElementNS(ns, "circle");
  let x: number,
    y: number,
    angle = 0;
  let points: Point[];
  if (!side && to.y - from.y > (from.h + to.h) / 2 + 8) {
    const a = from.y + from.h / 2,
      b = to.y - to.h / 2 - 2;
    const bend = kind === "fork" ? a + 12 : kind === "merge" ? b - 16 : (a + b) / 2;
    x = kind === "fork" ? to.x : kind === "merge" ? from.x : (from.x + to.x) / 2;
    y = kind === "fork" ? b - 9 : kind === "merge" ? b - 25 : bend;
    points = [
      { x: from.x, y: a },
      { x: from.x, y: bend },
      { x: to.x, y: bend },
      { x: to.x, y: b },
    ];
  } else {
    side ||= 1;
    const self = from === to;
    const a = from.x + (side * from.w) / 2,
      b = to.x + side * (to.w / 2 + 2);
    x =
      (side > 0 ? Math.max(a, b, rail) : Math.min(a, b, -rail)) +
      side * ((rail < 150 ? 76 : 119) + lane * (rail < 150 ? 9 : 19));
    const y1 = from.y + (self ? 17 : 0),
      y2 = to.y - (self ? 17 : 0);
    y = (y1 + y2) / 2;
    points = [
      { x: a, y: y1 },
      { x, y: y1 },
      { x, y: y2 },
      { x: b, y: y2 },
    ];
    angle = 90 * side;
  }
  const end = points[points.length - 1];
  path.setAttribute("d", rounded(points));
  head.setAttribute("d", "M-4.5 -7L0 0L4.5 -7");
  head.setAttribute("transform", "translate(" + end.x + " " + end.y + ") rotate(" + angle + ")");
  dot.setAttribute("cx", String(points[0].x));
  dot.setAttribute("cy", String(points[0].y));
  dot.setAttribute("r", "3.3");
  wire.classList.add("wire");
  if (side < 0) wire.classList.add("loop");
  if (active) wire.classList.add("live");
  wire.append(path, head, dot);
  const group = el("div", "connection");
  if (side) group.classList.add("side");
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
    center(pill, x, y);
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
  scene.append(columns, edges, nodes, badges);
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
  const select = button("Select", "MousePointer2", () => setHand(false)),
    hand = button("Pan", "Hand", () => setHand(true));
  const tools = el("div", "floating modes");
  tools.append(select, hand);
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
    handMode = false;
  const origins = new Map<string, Point>(),
    positions = new Map<string, Point>(),
    boxes = new Map<string, Box>();
  let model: Model,
    scope: Scope | undefined,
    path: readonly string[] = [],
    order: string[] = [];
  const cards = new Map<string, HTMLElement>();
  let lastRequest = 0;
  function setHand(on: boolean) {
    handMode = on;
    node.classList.toggle("pan", on);
    select.classList.toggle("chosen", !on);
    hand.classList.toggle("chosen", on);
  }
  setHand(false);
  function apply() {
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
  function focusRoutes(key?: string) {
    edges.classList.toggle("highlight", !!key);
    for (const child of edges.querySelectorAll<HTMLElement>(".connection"))
      child.classList.toggle("outgoing", child.dataset.from === key);
  }
  function redraw() {
    edges.replaceChildren();
    badges.replaceChildren();
    hint.hidden = true;
    edges.classList.remove("highlight");
    const current = scope;
    if (!current) return;
    const visited = model.run?.history.filter((k) => order.includes(k)) ?? [];
    const last = visited.at(-1);
    const layout = graph ? [] : lanes();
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
          const target = cards.get(stage);
          badge.onpointerenter = badge.onfocus = () => target?.classList.add("destination");
          badge.onpointerleave = badge.onblur = () => target?.classList.remove("destination");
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
          kind,
        );
        group.dataset.from = name;
      });
    });
  }
  function edit(name: string) {
    if (model.run || !validate(model.text).data) return;
    send(Msg.Line({ line: validate(model.text).lines.get(name) ?? 0 }));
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
      card.onpointerenter = card.onfocus = () => focusRoutes(name);
      card.onpointerleave = card.onblur = () => focusRoutes();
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
        worker.append(svg("Bot"), s.worker);
        const heading = el("span", "stage-title", label);
        text.append(heading, worker);
        card.append(illustration(stageArt(name, s["x-studio-icon"], !!s.stages)), text);
        if (s.gates) {
          const gate = el("span", "gate");
          gate.append(svg("LockKeyhole"), "Human gate");
          card.append(gate);
        }
        if (s.stages) card.append(svg("Layers"));
        card.append(
          svg(
            model.run?.history.includes(name) && model.run.node !== name
              ? "CircleCheck"
              : "Ellipsis",
          ),
        );
        card.title =
          label +
          " · " +
          (typeof s.prompt === "string" ? s.prompt : (s.prompt?.file ?? "Nested scope"));
      } else {
        card.append(svg(name === "start" ? "Play" : "Flag"), label);
        if (name === "end") card.disabled = true;
      }
      if (model.run?.node === name) card.classList.add("active");
      else if (model.run?.history.includes(name)) card.classList.add("done");
      card.onclick = (event) => {
        if ((event.detail === 0 || !moved) && !handMode && name !== "end") edit(name);
      };
      nodes.append(card);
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
    const narrow = node.clientWidth < 600;
    node.classList.toggle("narrow", narrow);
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
        (node.clientWidth - 24) / geometry.width,
        Math.max(0.12, (height - reserve) / geometry.height),
      );
      pan = { x: 0, y: compact ? -24 : -6 };
      apply();
      render();
      return;
    }
    const reserve = narrow ? 110 : 52;
    const room = height - reserve;
    const hStage = Math.max(66, Math.min(78, (room - 76 - (n + 1) * 45) / n));
    const wStage = narrow ? 258 : 336;
    const gaps = order.slice(0, -1).map((key, i) => {
      const to = key === "start" ? scope?.start.to : scope?.stages[key].to;
      return Array.isArray(to) && to.some((e) => e.stage === order[i + 1]) ? 50 : 30;
    });
    const minTotal = n * hStage + 76 + gaps.reduce((a, b) => a + b, 0);
    const padding = Math.max(0, Math.min(27, (room - minTotal) / (n + 1)));
    const total = minTotal + padding * (n + 1);
    const branched =
      scope &&
      (Array.isArray(scope.start.to) ||
        Object.values(scope.stages).some((s) => Array.isArray(s.to)));
    const laneCount = lanes().reduce((max, n) => Math.max(max, n), 0);
    const width = branched ? (narrow ? 580 + 18 * laneCount : 780 + 38 * laneCount) : wStage + 55;
    scale = scope ? Math.min(1.08, Math.max(0.22, room / total), node.clientWidth / width) : 1;
    pan = { x: 0, y: narrow ? -21 : 0 };
    boxes.clear();
    origins.clear();
    let y = -total / 2;
    for (const [i, key] of order.entries()) {
      const term = key === "start" || key === "end";
      const h = term ? 38 : hStage,
        w = term ? 110 : wStage;
      const delta = positions.get(key) ?? { x: 0, y: 0 };
      const origin = { x: 0, y: y + h / 2 };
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
    if (
      e.button > 1 ||
      !(e.target instanceof Element) ||
      e.target.closest(".floating,.crumb,.empty,.connection,.lane button,.route-badge")
    )
      return;
    const card = handMode || e.button === 1 ? null : e.target.closest<HTMLElement>(".stage");
    if (!handMode && e.target.closest(".terminal")) return;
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
      center(drag.card, pos.x, pos.y);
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
      scope = scopeAt(data, path);
      const keys = scope ? ["start", ...Object.keys(scope.stages), "end"] : [];
      const previousGraph = graph;
      if (!old || old.visible !== m.visible || changed) graph = scope && parallelLayout(scope);
      const structureChanged = JSON.stringify(previousGraph) !== JSON.stringify(graph);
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
      } else if (old.visible !== m.visible || old.run !== m.run) render();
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
    destroy: () => observer.disconnect(),
  };
}
