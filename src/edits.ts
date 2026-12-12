import { isMap, isScalar } from "yaml";
import { branches, change, scopePath, type Scope, type Target, type Stage } from "./factory";

export function insertionPoints(scope: Scope) {
  return ["start", ...Object.keys(scope.stages)].flatMap((from) => {
    const to = from === "start" ? scope.start.to : scope.stages[from].to;
    return branches(to).map((edge, index) => ({
      from,
      index,
      ...edge,
      conditional: typeof to !== "string",
    }));
  });
}
export function insertStage(
  text: string,
  path: readonly string[],
  name: string,
  worker: string,
  prompt: string,
  point?: ReturnType<typeof insertionPoints>[number],
  foreman = "foreman",
  icon?: string,
) {
  return change(text, (doc) => {
    const base = scopePath(path);
    const stage = { worker, prompt, ...(icon ? { "x-studio-icon": icon } : {}) };
    if (!point) {
      doc.setIn(base, {
        worker: foreman,
        start: { to: name },
        stages: { [name]: { ...stage, to: "end" } },
      });
      return;
    }
    const stages = [...base, "stages"];
    const source = point.from === "start" ? [...base, "start"] : [...stages, point.from];
    doc.setIn([...source, "to", ...(point.conditional ? [point.index, "stage"] : [])], name);
    doc.setIn([...stages, name], { ...stage, to: point.stage });
    const map = doc.getIn(stages, true);
    if (isMap(map)) {
      const index = map.items.findIndex((p) => isScalar(p.key) && p.key.value === point.from);
      const pair = map.items.pop();
      if (pair) map.items.splice(index + 1, 0, pair);
    }
  });
}
export function removeStage(text: string, path: readonly string[], scope: Scope, name: string) {
  return change(text, (doc) => {
    const base = scopePath(path);
    if (Object.keys(scope.stages).length === 1 && path.length === 0) {
      doc.deleteIn(base);
      return;
    }
    const target = branches(scope.stages[name].to).find((e) => e.stage !== name)?.stage ?? "end";
    for (const point of insertionPoints(scope)) {
      if (point.stage !== name) continue;
      const source = point.from === "start" ? ["start"] : ["stages", point.from];
      doc.setIn(
        [...base, ...source, "to", ...(point.conditional ? [point.index, "stage"] : [])],
        target,
      );
    }
    doc.deleteIn([...base, "stages", name]);
  });
}
export function updateStage(
  text: string,
  path: readonly string[],
  name: string,
  values: Partial<Stage> & { to: Target },
) {
  return change(text, (doc) => {
    const base = [...scopePath(path), ...(name === "start" ? ["start"] : ["stages", name])];
    for (const [key, value] of Object.entries(values)) {
      if (JSON.stringify(doc.getIn([...base, key])) === JSON.stringify(value)) continue;
      if (value == null) doc.deleteIn([...base, key]);
      else doc.setIn([...base, key], value);
    }
  });
}

export const positionKey = "x-studio-offset";
export function positionStage(
  text: string,
  path: readonly string[],
  name: string,
  delta: { x: number; y: number },
) {
  return change(text, (doc) => {
    const at = [...scopePath(path), "stages", name, positionKey];
    const node = doc.createNode({ x: Math.round(delta.x), y: Math.round(delta.y) });
    node.flow = true;
    doc.setIn(at, node);
  });
}
export function resetPositions(text: string, path: readonly string[], keys: string[]) {
  return change(text, (doc) => {
    for (const name of keys) doc.deleteIn([...scopePath(path), "stages", name, positionKey]);
  });
}
