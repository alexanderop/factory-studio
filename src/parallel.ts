import { branches, title, type Scope } from "./factory";

export type Lane = { label: string; keys: string[]; condition: string };
export type Parallel = {
  trunk: string[];
  lanes: Lane[];
  exits: string[];
};

function laneLabel(keys: string[], scope: Scope) {
  // Allow an inserted stage with a different name to keep the lane's identity.
  const parts = keys.map((k) => k.split(/[-_]/));
  const prefix: string[] = [];
  for (const word of parts[0].slice(0, -1)) {
    if (parts.filter((words) => words[prefix.length] === word).length <= keys.length / 2) break;
    prefix.push(word);
  }
  return prefix.length && keys.length > 1
    ? title(prefix.join("-"))
    : (scope.stages[keys[0]].displayName ?? title(keys[0]));
}

// Remove the common entry chain and shared exits, then group connected stages.
// A shortcut to the middle of a branch must not create another column.
export function parallelLayout(scope: Scope): Parallel | undefined {
  const stages = Object.keys(scope.stages);
  if (stages.length < 7) return;
  const targets = (key: string) =>
    branches(key === "start" ? scope.start.to : scope.stages[key].to).map((e) => e.stage);
  const trunk = ["start"];
  let fork = "start";
  while (targets(fork).length === 1) {
    fork = targets(fork)[0];
    if (fork === "end" || trunk.includes(fork)) return;
    trunk.push(fork);
  }
  const sources = new Map<string, Set<string>>();
  for (const key of ["start", ...stages]) {
    for (const dest of targets(key)) {
      if (!sources.has(dest)) sources.set(dest, new Set());
      sources.get(dest)?.add(key);
    }
  }
  const exits = stages.filter(
    (k) => targets(k).every((t) => t === "end") && (sources.get(k)?.size ?? 0) > 1,
  );
  if (exits.length > 2) return;
  const available = new Set(stages.filter((k) => !trunk.includes(k) && !exits.includes(k)));
  const forkRoutes = branches(fork === "start" ? scope.start.to : scope.stages[fork].to);
  const lanes: Lane[] = [];
  for (const entry of targets(fork)) {
    if (!available.has(entry)) continue;
    const group = new Set([entry]);
    for (const key of group) {
      available.delete(key);
      for (const neighbor of [...targets(key), ...(sources.get(key) ?? [])]) {
        if (available.has(neighbor)) group.add(neighbor);
      }
    }
    // Prefer the entry that walks the most stages before a loop or exit.
    // YAML order breaks ties when two entries form a cycle.
    const walk = (first: string) => {
      const seen = new Set([first]);
      for (const key of seen) {
        const next = targets(key).find((t) => group.has(t) && !seen.has(t));
        if (next) seen.add(next);
      }
      return [...seen];
    };
    const entries = stages.filter((k) => group.has(k) && sources.get(k)?.has(fork));
    const keys = entries.map(walk).sort((a, b) => b.length - a.length)[0];
    for (const key of stages) if (group.has(key) && !keys.includes(key)) keys.push(key);
    const condition = forkRoutes.find((e) => e.stage === keys[0])?.when ?? "";
    lanes.push({ label: laneLabel(keys, scope), keys, condition });
  }
  if (available.size || lanes.length < 2) return;
  return { trunk, lanes, exits };
}

// Main paths use the space between rows. Alternate outcomes stay beside their
// source so dozens of routes to one exit do not cross unrelated branches.
export function routeKind(graph: Parallel, from: string, to: string, index: number, scope: Scope) {
  const source = graph.lanes.find((l) => l.keys.includes(from));
  if (!source) {
    if (graph.exits.includes(from) || from !== graph.trunk.at(-1)) return "main";
    return graph.lanes.some((l) => l.keys[0] === to) ? "fork" : "alternate";
  }
  const i = source.keys.indexOf(from);
  if (source.keys[i + 1] === to) return "main";
  if (source.keys.includes(to) && source.keys.indexOf(to) <= i) return "return";
  if (i === source.keys.length - 1) {
    const routes = branches(scope.stages[from].to);
    if (routes.findIndex((e) => graph.exits.includes(e.stage) || e.stage === "end") === index)
      return "merge";
  }
  return "alternate";
}

export type Point = { x: number; y: number };
export type Box = Point & { w: number; h: number };

export function laneGeometry(graph: Parallel, focused: Lane | undefined) {
  const lanes = focused ? [focused] : graph.lanes;
  const depth = Math.max(...lanes.map((l) => l.keys.length));
  const pitch = 282;
  const width = focused ? 310 : 232;
  const boxes = new Map<string, Box>();
  const height =
    50 + (graph.trunk.length - 1) * 78 + 50 + depth * 80 + (graph.exits.length ? 86 : 0) + 32;
  let y = -height / 2;
  const branchingStart = graph.trunk.length === 1;
  boxes.set("start", { x: 0, y: y + 15, w: branchingStart ? 300 : 94, h: 30 });
  y += 50;
  for (const key of graph.trunk.slice(1)) {
    boxes.set(key, { x: 0, y: y + 27, w: 300, h: 54 });
    y += 78;
  }
  const columns = lanes.map((lane, index) => {
    const x = (index - (lanes.length - 1) / 2) * pitch;
    lane.keys.forEach((key, i) => boxes.set(key, { x, y: y + 50 + 27 + i * 80, w: width, h: 54 }));
    return { lane, x, y, w: width + 26, h: depth * 80 + 50 };
  });
  y += 50 + depth * 80;
  graph.exits.forEach((key, i) => {
    boxes.set(key, { x: (i - (graph.exits.length - 1) / 2) * 202, y: y + 32, w: 188, h: 54 });
  });
  boxes.set("end", { x: 0, y: height / 2 - 15, w: 94, h: 30 });
  return {
    boxes,
    columns,
    width: Math.max(graph.exits.length * 202, focused ? 390 : pitch * lanes.length),
    height,
  };
}
