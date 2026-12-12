import { Ajv2020 } from "ajv/dist/2020";
import { isMap, isNode, LineCounter, parseDocument } from "yaml";
import common from "./spec/common.schema.json";
import factory from "./spec/factory.schema.json";

export interface Edge {
  stage: string;
  when: string;
}
export type Target = string | Edge[];
export interface Gate {
  prompt: string;
  outputs: string;
  when?: string;
}
export interface Scope {
  worker: string;
  start: { to: Target };
  stages: Record<string, Stage>;
}
export interface Stage {
  "x-studio-offset"?: unknown;
  "x-studio-icon"?: unknown;
  displayName?: string | null;
  worker: string;
  to: Target;
  prompt?: string | { file: string };
  inputs?: string;
  outputs?: string;
  gates?: Record<string, Gate>;
  start?: Scope["start"];
  stages?: Scope["stages"];
}
export interface Factory {
  schemaVersion?: string;
  description?: string;
  name: string;
  blueprint?: Scope;
  codeForges?: string[];
  repositories: { codeForge?: string }[];
}
export type Issue = { line: number; message: string };
export type Report = { issues: Issue[]; data?: Factory; lines: Map<string, number> };
export const branches = (to: Target): Edge[] =>
  typeof to === "string" ? [{ stage: to, when: "" }] : to;
export const title = (name: string) =>
  name.replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase());
export function nestedScope(s: Stage): Scope | undefined {
  return s.stages && s.start ? { worker: s.worker, stages: s.stages, start: s.start } : undefined;
}
export function scopeAt(factory: Factory, path: readonly string[]) {
  let scope = factory.blueprint;
  for (const name of path) {
    if (!scope || !Object.hasOwn(scope.stages, name)) return;
    scope = nestedScope(scope.stages[name]);
  }
  return scope;
}
export const scopePath = (path: readonly string[]) => [
  "blueprint",
  ...path.flatMap((k) => ["stages", k]),
];
const ajv = new Ajv2020({ strict: false, allErrors: true, ownProperties: true }).addSchema(
  common,
  "common.schema.json",
);
const checkOpen = ajv.compile<Factory>(factory);
// A bounded compatibility profile for the fields in Warp's published examples.
// Do not rewrite the document or silently accept Warp fields in Open Factory Spec.
const defaults = factory.properties.workerDefaults;
export const warpSchema = {
  ...factory,
  properties: {
    ...factory.properties,
    schemaVersion: {
      type: "string",
      const: "v1alpha1",
      description: "Selects the Warp compatibility profile used by the bundled examples.",
    },
    alias: {
      type: "string",
      minLength: 1,
      description: "Short display name for this factory in Warp.",
    },
    credentialStrategy: {
      type: "string",
      minLength: 1,
      description: "How Warp selects credentials for factory runs.",
      examples: ["EXECUTOR"],
    },
    github: {
      type: "object",
      description: "GitHub integration settings for this Warp factory.",
      properties: {
        mcpEnabled: { type: "boolean", description: "Enable GitHub MCP access for the factory." },
      },
      additionalProperties: false,
    },
    workerDefaults: {
      ...defaults,
      properties: {
        ...defaults.properties,
        workerHost: {
          type: "string",
          minLength: 1,
          description: "Name of the host that runs workers by default.",
          examples: ["factory-worker"],
        },
      },
    },
  },
};
const checkWarp = ajv.compile<Factory>(warpSchema);

// Validation and editor help share the same source offsets, including on incomplete documents.
export function parseSource(text: string) {
  const counter = new LineCounter();
  const doc = parseDocument(text, { lineCounter: counter, prettyErrors: false });
  return { text, doc, counter };
}
let source: ReturnType<typeof parseSource> | undefined;
export function factorySource(text: string) {
  if (source?.text !== text) source = parseSource(text);
  return source;
}

function analyze(text: string): Report {
  const lines = new Map<string, number>();
  const issues: Issue[] = [];
  try {
    const { counter, doc } = factorySource(text);
    function line(path: string[]) {
      while (path.length) {
        const node = doc.getIn(path, true);
        if (isNode(node) && node.range) return counter.linePos(node.range[0]).line;
        path.pop();
      }
      return 1;
    }
    function issue(path: string[], message: string) {
      const label = path.length ? path.join(".") + " · " : "";
      issues.push({ line: line([...path]), message: label + message });
    }
    for (const e of [...doc.errors, ...doc.warnings])
      issues.push({ line: counter.linePos(e.pos[0]).line, message: e.message });
    if (issues.length) return { issues, lines };
    const data: unknown = doc.toJS({ maxAliasCount: 50 });
    const check = doc.get("schemaVersion") === "v1alpha1" ? checkWarp : checkOpen;
    if (!check(data)) {
      for (const err of check.errors ?? []) {
        const path = err.instancePath
          .split("/")
          .slice(1)
          .map((k) => k.replaceAll("~1", "/").replaceAll("~0", "~"));
        if (err.keyword === "additionalProperties") path.push(err.params.additionalProperty);
        const message =
          err.keyword === "const"
            ? 'Expected "' + err.params.allowedValue + '"'
            : err.keyword === "additionalProperties"
              ? "Unknown field"
              : (err.message ?? "Invalid value");
        issue(path, message);
      }
      return { issues, lines };
    }
    if ((data.codeForges?.length ?? 0) > 1)
      data.repositories.forEach((repo, index) => {
        if (!repo.codeForge)
          issue(["repositories", String(index)], "Specify codeForge when using multiple forges");
      });
    function visit(scope: Scope, path: string[], parents: string[]) {
      const scopeWorkers = [...parents, scope.worker];
      const graph = new Map<string, string[]>();
      function connect(from: string, to: Target, at: string[]) {
        graph.set(
          from,
          branches(to).map((e) => e.stage),
        );
        branches(to).forEach(({ stage }, index) => {
          if (stage === "end" && from !== "start") return;
          if (!Object.hasOwn(scope.stages, stage))
            issue(
              [...at, "to", ...(typeof to === "string" ? [] : [String(index), "stage"])],
              "Expected a sibling stage, got “" + stage + "”",
            );
        });
      }
      connect("start", scope.start.to, [...path, "start"]);
      for (const [name, s] of Object.entries(scope.stages)) {
        const key = [...path, "stages", name];
        if (lines.has(name)) issue(key, "Stage names must be globally unique");
        const nodes = doc.getIn([...path, "stages"], true);
        const keyNode = isMap(nodes)
          ? nodes.items.find(
              (pair) => isNode(pair.key) && "value" in pair.key && pair.key.value === name,
            )?.key
          : undefined;
        lines.set(
          name,
          isNode(keyNode) && keyNode.range
            ? counter.linePos(keyNode.range[0]).line
            : line([...key]),
        );
        connect(name, s.to, key);
        const nested = nestedScope(s);
        if (nested) {
          if (scopeWorkers.includes(s.worker)) issue(key, "Circular worker containment");
          visit(nested, key, scopeWorkers);
        } else if (parents.includes(s.worker))
          issue(key, "An ancestor worker cannot run inside a nested scope");
        if (
          typeof s.prompt === "object" &&
          /^(?:[/\\]|\w+:)|(?:^|[/\\])\.\.(?:[/\\]|$)/.test(s.prompt.file)
        )
          issue([...key, "prompt", "file"], "Use a path inside the factory");
      }
      const reachable = new Set(["start"]);
      for (const k of reachable) for (const t of graph.get(k) ?? []) reachable.add(t);
      if (!reachable.has("end")) issue([...path, "start"], "No path from start to end");
    }
    if (data.blueprint) visit(data.blueprint, ["blueprint"], []);
    return issues.length ? { issues, lines } : { data, lines, issues };
  } catch (e) {
    return {
      issues: [{ line: 1, message: e instanceof Error ? e.message : "Cannot read YAML" }],
      lines,
    };
  }
}
let cached: { text: string; report: Report } | undefined;
export function validate(text: string) {
  if (cached?.text !== text) cached = { text, report: analyze(text) };
  return cached.report;
}

export function change(text: string, update: (doc: ReturnType<typeof parseDocument>) => void) {
  const doc = parseDocument(text);
  update(doc);
  return doc.toString({ lineWidth: 0 });
}
