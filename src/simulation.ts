import { Schema } from "effect";
import { branches, nestedScope, scopeAt, title, type Factory } from "./factory";

export const Run = Schema.Struct({
  path: Schema.Array(Schema.String),
  node: Schema.String,
  gate: Schema.Number,
  returned: Schema.Boolean,
  history: Schema.Array(Schema.String),
  paused: Schema.Boolean,
});
export type Run = typeof Run.Type;
export const start = (): Run => ({
  path: [],
  node: "start",
  gate: 0,
  returned: false,
  history: [],
  paused: false,
});

export function describe(data: Factory, run: Run) {
  const scope = scopeAt(data, run.path);
  if (!scope) throw new Error("Missing simulation scope");
  const s = scope.stages[run.node];
  const enter = s && nestedScope(s) && !run.returned;
  const gate = !enter ? Object.entries(s?.gates ?? {})[run.gate] : undefined;
  const edges = run.node === "end" || enter || gate ? [] : branches(s?.to ?? scope.start.to);
  const choices = edges.filter((edge) => edge.when);
  const done = run.node === "end" && !run.path.length;
  const prompt = typeof s?.prompt === "string" ? s.prompt : s?.prompt?.file;
  const label = s?.displayName ?? title(run.node);
  const description = done
    ? "The factory reached the end of the blueprint."
    : run.node === "start"
      ? scope.worker + " starts this workflow."
      : run.node === "end"
        ? "Return to the enclosing workflow."
        : enter
          ? "Enter the nested workflow."
          : run.returned
            ? "Nested workflow complete."
            : prompt;
  const mode = s ? (s.worker === scope.worker ? "Inline" : "Child run") : "Scope";
  return {
    label,
    description,
    mode,
    worker: s?.worker ?? scope.worker,
    gate,
    edges,
    choices,
    done,
    enter,
    outputs: s?.outputs,
    inputs: s?.inputs,
  };
}

export function advance(data: Factory, run: Run, answer?: string): Run {
  const { done, enter, gate, choices, edges } = describe(data, run);
  if (done) return run;
  if (gate) {
    if (!answer?.trim()) return run;
    return { ...run, gate: run.gate + 1, history: [...run.history, gate[0] + ": " + answer] };
  }
  if (choices.length && !choices.some((edge) => edge.stage === answer)) return run;
  const history = [...run.history, run.node];
  const next = { ...run, history, gate: 0, returned: false };
  if (enter) return { ...next, path: [...run.path, run.node], node: "start" };
  if (run.node === "end")
    return { ...next, path: run.path.slice(0, -1), node: run.path.at(-1) ?? "end", returned: true };
  return { ...next, node: answer ?? edges[0].stage };
}
