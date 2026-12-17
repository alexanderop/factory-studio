import { isMap, isNode, isScalar, isSeq, isAlias, type YAMLMap, type Scalar } from "yaml";
import { factorySource } from "../factory";
import {
  constraint,
  describeType,
  refName,
  resolve,
  rootSchema,
  studioFields,
  supplemental,
  variant,
  type Schema,
} from "./schema";

type Status =
  | "Required"
  | "Optional"
  | "Conditional"
  | "Extension"
  | "Unknown"
  | "Stage"
  | "Gate"
  | "Server"
  | "Entry";
export type Help = {
  name: string;
  path: string;
  status: Status;
  type: string;
  description: string;
  detail?: string | undefined;
  target?: { line: number; pos: number };
};
export type Token = { from: number; to: number; kind: string; help: Help };
export type FieldContext = {
  legacy?: boolean;
  path: string;
  field: string;
  role: string;
  entry: boolean;
  extension: boolean;
};
export type Context = FieldContext & {
  owners: string[];
  scope: Map<string, { line: number; pos: number }>;
};
const dynamicNames: Record<string, Status> = {
  stages: "Stage",
  gates: "Gate",
  mcpServers: "Server",
};
const mapDescriptions: Record<string, string> = {
  env: "Environment variable passed to the local MCP server. Its value must be a string.",
  headers: "HTTP header sent to the remote MCP server. Its value must be a string.",
};
function statusFor(ctx: FieldContext, parent: Schema, key: string): Status {
  if (parent.required?.includes(key)) return "Required";
  if (
    (["blueprint", "blueprintStage"].includes(ctx.role) &&
      [
        "worker",
        "extends",
        "start",
        "stages",
        "workers",
        "params",
        "staffing",
        "gateOverrides",
      ].includes(key)) ||
    (ctx.field === "workerDefaults" && ["model", "harness"].includes(key)) ||
    (ctx.role === "blueprintStage" && ["prompt", "start", "stages"].includes(key)) ||
    (ctx.role === "mcpServerEntry" && ["url", "command"].includes(key)) ||
    (ctx.role === "harnessAuth" && key === "secretName") ||
    (ctx.field === "repositories" && key === "codeForge")
  )
    return "Conditional";
  if (ctx.role === "harnessAuth" && key === "source") return "Required";
  return "Optional";
}
export function fieldHelp(ctx: FieldContext, parent: Schema, key: string, path: string) {
  let schema: Schema = {};
  let status: Status;
  let description: string | undefined;
  let detail: string | undefined;
  if (ctx.extension) {
    status = "Extension";
    description = "Custom data defined by the tool that owns this extension.";
  } else if (parent.properties && Object.hasOwn(parent.properties, key)) {
    schema = resolve(parent.properties[key], ctx.legacy);
    status = statusFor(ctx, parent, key);
    if (Object.hasOwn(supplemental, path)) description = supplemental[path];
    if (key === "to")
      description = ctx.entry
        ? "Where this workflow starts. Choose a stage in the same scope or list conditions in order. You cannot start at ‘end’."
        : "Choose the next sibling stage or use ‘end’ to finish this scope. For multiple routes, list stage and when pairs in order.";
    if (ctx.role === "blueprint" && key === "worker")
      description = "Names the foreman worker that directs this workflow.";
    if (ctx.role === "blueprintStage" && key === "worker")
      description =
        "The worker that runs this stage. Using the enclosing worker runs it inline. A different worker starts a child run.";
    if (ctx.role === "blueprintStage" && key === "prompt")
      description =
        "Instructions the worker follows at this stage. Use a prompt for a single task, or replace it with start and stages for a nested workflow.";
    if (ctx.entry && key === "stage")
      description =
        "First stage to run if this condition matches. Choose a stage in this scope. Entry transitions cannot target ‘end’.";
    if (ctx.role === "requiredRepos/items" && key === "codeForge")
      description = "Choose the forge if this repository name and owner appear on multiple forges.";
    else if (key === "codeForge")
      description =
        "Hosting platform for this repository. Required when the factory lists more than one forge.";
    if (ctx.role === "blueprintStage" && ["start", "stages"].includes(key))
      detail = "Nested stages require both start and stages. Omit prompt.";
    if (ctx.role === "blueprintStage" && key === "prompt")
      detail = "Use inline text or a file such as { file: stages/plan.md }.";
    if (ctx.role === "mcpServerEntry" && ["url", "command"].includes(key))
      detail = "Choose exactly one of command or url.";
    if (ctx.field === "workerDefaults" && ["model", "harness"].includes(key))
      detail = "Choose exactly one of model or harness.";
    if (ctx.role === "harnessAuth" && key === "source")
      description =
        "Use secret with a secretName, or environment to read credentials from the runtime.";
    if (key === "secrets" && !ctx.path)
      detail = "List names only. Keep secret values outside the YAML.";
    if (key === "schemaVersion" && schema.const !== "v1alpha1")
      detail = ctx.legacy
        ? 'Use "0.1" in quotes. Change to "0.2.0" before adding hooks or shared components.'
        : 'Use "0.2.0" in quotes. This version adds hooks and shared components. Existing "0.1" files keep their original rules.';
    if (key === "hooks")
      detail =
        ctx.field === "workerDefaults"
          ? "New in 0.2.0. A worker can replace this list or clear it with hooks: []. Factory hooks still apply."
          : "New in 0.2.0. These checks always follow the worker’s own hooks. Only the runtime executes them.";
    if (key === "extends")
      detail =
        ctx.role === "blueprintStage"
          ? "New in 0.2.0. Import a workflow such as warp/core@^1. Keep to for the return route. Omit worker, prompt, start and stages."
          : "New in 0.2.0. Import the whole graph, for example warp/core@^1. Omit worker, start and stages. The runtime resolves them.";
    if (key === "params")
      detail =
        "New in 0.2.0. Fill a named prompt parameter on an imported stage. The runtime checks the name and value.";
    if (key === "staffing")
      detail =
        "New in 0.2.0. Reassign a single imported stage or use foreman to change the coordinator.";
    if (key === "workers")
      detail =
        "New in 0.2.0. Replace a worker throughout this import. Omit the version in the key. The local worker must extend the same component.";
    if (key === "gateOverrides")
      detail =
        "New in 0.2.0. Change an imported gate, remove it with null or add one with both prompt and outputs.";
    if (key === "worker" && !ctx.legacy && ["blueprint", "blueprintStage"].includes(ctx.role))
      detail = "Use a local worker or a versioned shared worker. Omit worker when using extends.";
  } else if (typeof parent.additionalProperties === "object") {
    schema = resolve(parent.additionalProperties, ctx.legacy);
    status = Object.hasOwn(dynamicNames, ctx.field) ? dynamicNames[ctx.field] : "Entry";
    if (status === "Stage")
      detail = "Use a unique ID without /. Reserved names are start, end and foreman.";
    if (status === "Entry" && Object.hasOwn(mapDescriptions, ctx.field))
      description = mapDescriptions[ctx.field];
  } else if (key.startsWith("x-") && parent.patternProperties?.["^x-"]) {
    status = "Extension";
    if (ctx.role === "blueprintStage" && Object.hasOwn(studioFields, key))
      schema = studioFields[key];
    else
      description =
        "Tool-specific configuration. The spec allows names beginning with x- here and leaves their contents to the tool.";
  } else {
    status = "Unknown";
    description = "This field is not defined at this location.";
    const fields = Object.keys(parent.properties ?? {});
    if (fields.length) detail = "Available fields · " + fields.join(", ");
  }
  const help: Help = {
    name: key,
    path,
    status,
    type: describeType(schema),
    description: description ?? schema.description ?? "Value in the factory configuration.",
    detail: detail ?? constraint(schema),
  };
  return { schema, help };
}

function valueKind(value: unknown, ctx: Context) {
  if (value === null) return "null";
  if (typeof value !== "string") return typeof value;
  if (ctx.extension) return "string";
  if (ctx.field === "stage" || ctx.field === "to") return value === "end" ? "end" : "reference";
  if (ctx.field === "worker" || ctx.field === "runner" || ctx.field === "workerHost")
    return "worker";
  if (ctx.field === "when") return "condition";
  if (
    [
      "schemaVersion",
      "source",
      "type",
      "model",
      "codeForge",
      "codeForges",
      "reasoningLevel",
      "credentialStrategy",
    ].includes(ctx.field)
  )
    return "constant";
  if (["file", "url", "secrets", "secretName"].includes(ctx.field)) return "resource";
  return "string";
}

function keyKind(help: Help, root: boolean) {
  switch (help.status) {
    case "Stage":
      return "definition";
    case "Gate":
      return "gate";
    case "Server":
    case "Entry":
      return "identifier";
    case "Extension":
      return "extension";
    case "Unknown":
      return "unknown";
  }
  return root ? "root" : "key";
}
export function tokensFor(text: string): Token[] {
  const tokens: Token[] = [];
  function add(node: unknown, kind: string, help: Help) {
    if (!isNode(node) || !node.range) return;
    const [from, end] = node.range;
    let to = Math.min(text.length, end);
    while (to > from && text[to - 1] === "\n") to--;
    if (isScalar(node) && (node.type === "BLOCK_LITERAL" || node.type === "BLOCK_FOLDED")) {
      // The header can contain a trailing comment that isn't part of the text.
      const newline = text.indexOf("\n", from);
      const header = text.slice(from, newline < 0 ? to : newline).split(/\s/)[0];
      tokens.push({ from, to: from + header.length, kind: "block", help });
      if (newline >= 0 && newline + 1 < to) tokens.push({ from: newline + 1, to, kind, help });
      return;
    }
    if (to > from) tokens.push({ from, to, kind, help });
  }
  visitFactory(factorySource(text), { add });
  return tokens;
}

type Visitor = {
  add?: (node: unknown, kind: string, help: Help) => void;
  key?: (key: Scalar, map: YAMLMap, schema: Schema, ctx: Context) => void;
  value?: (value: Scalar, schema: Schema, ctx: Context) => void;
};

// Highlighting, hover and completion must agree on field roles and nested scopes.
export function visitFactory({ doc, counter }: ReturnType<typeof factorySource>, visitor: Visitor) {
  const version = doc.get("schemaVersion");
  const legacy = version === "0.1" || version === "v1alpha1";
  function visit(node: unknown, schema: Schema, ctx: Context, help?: Help) {
    if (isMap(node)) {
      const parent = variant(schema, "object");
      let scope = ctx.scope;
      if (ctx.role === "blueprint" || (ctx.role === "blueprintStage" && node.has("stages"))) {
        scope = new Map();
        const stages = node.get("stages", true);
        if (isMap(stages))
          for (const { key } of stages.items) {
            if (isScalar(key) && key.range)
              scope.set(String(key.value), {
                line: counter.linePos(key.range[0]).line,
                pos: key.range[0],
              });
          }
      }
      for (const { key, value } of node.items) {
        if (!isScalar(key)) continue;
        const name = String(key.value);
        const path = ctx.path ? ctx.path + "." + name : name;
        const child = fieldHelp(ctx, parent, name, path);
        const role = refName(child.schema) ?? "";
        visitor.key?.(key, node, parent, ctx);
        visitor.add?.(key, keyKind(child.help, !ctx.path), child.help);
        visit(
          value,
          child.schema,
          {
            // Leaf stages may run inline with their immediate owner. A nested
            // workflow must always pick a different worker from its ancestors.
            owners:
              role === "blueprintStages" && typeof node.get("worker") === "string"
                ? [...ctx.owners, String(node.get("worker"))]
                : ctx.role === "blueprintStage" &&
                    name === "worker" &&
                    !node.has("stages") &&
                    !node.has("start")
                  ? ctx.owners.slice(0, -1)
                  : ctx.owners,
            legacy,
            field: name,
            path,
            role,
            // Nested entry and child stages use their own scope. The stage's outgoing
            // transitions still point to siblings in its parent scope.
            scope: role === "blueprintStart" || role === "blueprintStages" ? scope : ctx.scope,
            entry: ctx.entry || role === "blueprintStart",
            extension: child.help.status === "Extension" && !child.schema.properties,
          },
          child.help,
        );
      }
    } else if (isSeq(node) && help) {
      const item = resolve(variant(schema, "array").items ?? {}, legacy);
      node.items.forEach((value, i) => {
        const path = ctx.path + "[" + i + "]";
        visit(
          value,
          item,
          { ...ctx, path, role: refName(item) ?? "" },
          {
            ...help,
            path,
            type: describeType(item),
            description:
              refName(item) === "nonEmptyString"
                ? help.description
                : (item.description ?? help.description),
            detail: constraint(item) ?? help.detail,
          },
        );
      });
    } else if (help && isAlias(node)) {
      visitor.add?.(node, "alias", {
        ...help,
        detail: "YAML alias · reuses the value of &" + node.source,
      });
    } else if (help && isScalar(node)) {
      if (help.status !== "Entry") visitor.value?.(node, schema, ctx);
      if (!visitor.add) return;
      const kind =
        help.status === "Entry" && typeof node.value === "string"
          ? "string"
          : valueKind(node.value, ctx);
      let info = help;
      if (kind === "reference") {
        const target = ctx.scope.get(String(node.value));
        if (target) info = { ...help, target };
        else info = { ...help, detail: "No matching stage was found in this scope." };
      }
      if (kind === "end")
        info = {
          ...help,
          detail: ctx.entry
            ? "The start of a scope cannot target end."
            : "Finishes the current scope and returns to its parent, if present.",
        };
      visitor.add(node, kind, info);
    }
  }
  visit(doc.contents, rootSchema(version), {
    legacy,
    field: "",
    role: "",
    path: "",
    entry: false,
    extension: false,
    scope: new Map(),
    owners: [],
  });
}
