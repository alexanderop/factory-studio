import {
  snippetCompletion,
  type Completion,
  type CompletionResult,
} from "@codemirror/autocomplete";
import { isScalar, isSeq, stringify, type Scalar, type YAMLMap } from "yaml";
import { artKeys } from "../art";
import { parseSource } from "../factory";
import catalog from "../warp/catalog.json";
import { studioFields, type Schema } from "./schema";
import { fieldHelp, visitFactory, type Context } from "./tokens";

const marker = "__studio_cursor__";

// Give the parser a complete token even when the line is only an indent or a
// half-written key. Only an exact scalar at this offset can match the probe.
// Comments, block text and the middle of prose never become completion sites.
function cursorAt(text: string, pos: number, explicit: boolean) {
  const line = text.slice(text.lastIndexOf("\n", pos - 1) + 1, pos);
  const prefix = line.match(/[\w.-]*$/)![0];
  const from = pos - prefix.length;
  const to = pos + text.slice(pos).match(/^[\w.-]*/)![0].length;
  const quote = text[from - 1]?.match(/['"]/)?.[0] ?? "";
  const start = from - quote.length;
  const closed = quote !== "" && text[to] === quote;
  const stop = to + Number(closed);
  const before = line.slice(0, line.length - prefix.length - quote.length);
  const after = text.slice(stop).split("\n", 1)[0];
  const colon = /^\s*:/.test(after);
  const key = /^\s*(?:-\s+)?$/.test(before) || /[{,]\s*$/.test(before);
  const needsSpace = before.endsWith(":");
  if (!key && !/(?:\[|:)\s*$/.test(before)) return;
  if (!explicit && !prefix && ((key && !before.endsWith("- ")) || needsSpace || from !== to))
    return;
  const probe =
    text.slice(0, start) +
    (needsSpace ? " " : "") +
    marker +
    (key && !colon ? ": " : "") +
    text.slice(stop);
  return {
    from,
    to,
    probe,
    quote,
    colon,
    closed,
    needsSpace,
    block: !colon && !quote && !after.trim() && /^\s*$/.test(before),
    matches: (node: Scalar) =>
      node.value === marker && node.range?.[0] === start + Number(needsSpace),
  };
}
type Cursor = NonNullable<ReturnType<typeof cursorAt>>;

function excluded(ctx: Context, map: YAMLMap, name: string) {
  if (map.has(name)) return true;
  if (ctx.field === "workerDefaults") {
    if (name === "harness" && map.has("model")) return true;
    if (name === "model" && map.has("harness")) return true;
  }
  if (ctx.role === "blueprint" || ctx.role === "blueprintStage") {
    const inline = ["worker", "prompt", "start", "stages"];
    const overrides = ["params", "staffing", "workers", "gateOverrides"];
    if (inline.includes(name) && (map.has("extends") || overrides.some((k) => map.has(k))))
      return true;
    if (overrides.includes(name) && !map.has("extends")) return true;
    if (name === "extends" && inline.some((k) => map.has(k))) return true;
  }
  if (ctx.role === "blueprintStage") {
    if (name === "prompt" && (map.has("start") || map.has("stages"))) return true;
    if ((name === "start" || name === "stages") && map.has("prompt")) return true;
  }
  if (ctx.role === "mcpServerEntry") {
    const local = ["command", "args", "env"];
    const remote = ["url", "headers"];
    return (local.includes(name) ? remote : local).some((key) => map.has(key));
  }
  return ctx.role === "harnessAuth" && name === "secretName" && map.get("source") === "environment";
}

const gate =
  "#{1:approval}:\n\tprompt: #{2:Ready to ship?}\n\toutputs: #{3:Approve or request changes.}";
const stage =
  "#{1:build}:\n\tworker: #{2:task-worker}\n\tprompt: #{3:Implement the request.}\n\tto: end";
const blueprint =
  "blueprint:\n\tworker: foreman\n\tstart:\n\t\tto: #{1:build}\n\tstages:\n\t\t" +
  stage.replaceAll("\n", "\n\t\t");
const factory =
  'schemaVersion: "0.2.0"\nname: #{1:My factory}\nrepositories: []\nworkerDefaults:\n\tmodel: #{2:claude-sonnet-4-5}\n#{0}';

function freshName(base: string, names: { has(name: string): boolean }) {
  let name = base;
  for (let n = 2; names.has(name); n++) name = base + "-" + n;
  return name;
}

function fields(
  cursor: Cursor,
  map: YAMLMap,
  parent: Schema,
  ctx: Context,
  stages: Set<string>,
): Completion[] {
  const options: Completion[] = [];
  const block = cursor.block && !map.flow;
  if (block && !ctx.path && map.items.length === 1)
    options.push(
      snippetCompletion(factory, {
        label: "factory",
        type: "snippet",
        detail: "Starter YAML",
        info: "Insert a minimal factory. Use Tab to move from the name to the model and then to a new line for your blueprint.",
        boost: 12,
      }),
    );
  if (block && ctx.role === "blueprintStages")
    options.push(
      snippetCompletion(stage.replace("build", freshName("build", stages)), {
        label: "stage",
        type: "snippet",
        detail: "New stage",
      }),
    );
  if (block && ctx.field === "gates" && parent.additionalProperties)
    options.push(
      snippetCompletion(gate.replace("approval", freshName("approval", map)), {
        label: "gate",
        type: "snippet",
        detail: "Approval gate",
      }),
    );

  const names = Object.keys(parent.properties ?? {});
  if (ctx.role === "blueprintStage") names.push(...Object.keys(studioFields));
  for (const label of names) {
    if (excluded(ctx, map, label)) continue;
    const { schema, help } = fieldHelp(
      ctx,
      parent,
      label,
      ctx.path ? ctx.path + "." + label : label,
    );
    const option = {
      label,
      type: "property",
      detail: help.status,
      info: [help.description, help.detail].filter(Boolean).join(" "),
      boost: help.status === "Required" ? 9 : help.status === "Conditional" ? 4 : 0,
    };
    if (block && label === "blueprint")
      options.push(
        snippetCompletion(blueprint, {
          ...option,
          type: "snippet",
          detail: "Workflow",
          info: option.info + " Tab through the stage name, worker and prompt.",
        }),
      );
    else if (block && label === "gates")
      options.push(
        snippetCompletion("gates:\n\t" + gate.replaceAll("\n", "\n\t"), {
          ...option,
          type: "snippet",
          detail: "Approval gate",
        }),
      );
    else if (block && (schema.type === "object" || schema.type === "array"))
      options.push(
        snippetCompletion(label + ":\n\t" + (schema.type === "array" ? "- " : "") + "#{0}", option),
      );
    else
      options.push({
        ...option,
        apply:
          label + (cursor.closed ? "" : cursor.quote) + (cursor.colon || cursor.closed ? "" : ": "),
      });
  }
  return options;
}

type Source = ReturnType<typeof parseSource>;
function values(
  cursor: Cursor,
  source: Source,
  schema: Schema,
  ctx: Context,
  workers: Set<string>,
): Completion[] {
  const { doc } = source;
  const options = new Map<string, Completion>();
  function add(value: string | null | boolean, detail: string, type = "constant") {
    if (ctx.field === "worker" && ctx.owners.includes(String(value))) return;
    if (value === marker || (cursor.quote && typeof value !== "string")) return;
    const label = String(value);
    if (!label || label.includes("\n") || options.has(label)) return;
    const rendered = cursor.quote
      ? (cursor.quote === "'" ? label.replaceAll("'", "''") : JSON.stringify(label).slice(1, -1)) +
        (cursor.closed ? "" : cursor.quote)
      : typeof value === "string" &&
          ((ctx.path === "schemaVersion" && value !== "v1alpha1") || /[,[\]{}]/.test(value))
        ? JSON.stringify(value)
        : stringify(value, { lineWidth: 0, blockQuote: false }).trimEnd();
    options.set(label, { label, type, detail, apply: (cursor.needsSpace ? " " : "") + rendered });
  }
  const field = ctx.field;
  const forges = doc.get("codeForges", true);
  if (ctx.path === "schemaVersion") {
    add("0.2.0", "Open Factory");
    add("0.1", "Legacy spec");
    add("v1alpha1", "Warp");
  } else if (ctx.role === "sharedBlueprintRef") {
    add("warp/core@^1", "Shared blueprint");
  } else if (field === "to" || field === "stage") {
    for (const [name, target] of ctx.scope) {
      if (!["start", "foreman", "end"].includes(name) && !name.includes("/"))
        add(name, "Line " + target.line, "reference");
    }
    if (!ctx.entry) add("end", "Finish scope", "keyword");
  } else if (field === "worker" || field === "runner") {
    const example =
      doc.get("schemaVersion") === "v1alpha1" &&
      catalog.items.find((item) => item.name === doc.get("name"));
    if (example)
      for (const file of example.files) {
        const match =
          field === "worker"
            ? /^workers\/([^/]+)\/worker\.md$/.exec(file.name)
            : /^runners\/([^/]+)\.yaml$/.exec(file.name);
        if (match) add(match[1], file.detail || "Runner", "variable");
      }
    if (field === "worker") {
      for (const name of workers) add(name, "Worker", "variable");
      if (!options.size)
        add(ctx.path === "blueprint.worker" ? "foreman" : "task-worker", "Example");
      if (!ctx.legacy && ctx.role === "nonEmptyString" && ctx.path !== "blueprint.worker")
        add("warp/core/task-worker@1.0.0", "Shared worker");
    }
  } else if (ctx.role === "secretName" && !ctx.path.startsWith("secrets[")) {
    const secrets = doc.get("secrets", true);
    if (isSeq(secrets))
      for (const item of secrets.items)
        if (isScalar(item) && typeof item.value === "string")
          add(item.value, "Secret name", "variable");
  } else if (field === "codeForge" && isSeq(forges)) {
    for (const item of forges.items)
      if (isScalar(item) && typeof item.value === "string") add(item.value, "Configured");
    if (!options.size) for (const name of schema.examples ?? []) add(name, "Example");
  } else if (field === "x-studio-icon") {
    for (const icon of artKeys) add(icon, "Illustration");
  } else {
    for (const value of schema.enum ?? []) add(value, "Allowed");
    for (const value of schema.examples ?? []) add(value, "Example");
    if (schema.type === "boolean") {
      add(true, "Boolean");
      add(false, "Boolean");
    }
  }
  if (
    Array.isArray(schema.type) &&
    schema.type.includes("null") &&
    !["description", "displayName"].includes(field)
  )
    add(null, "Null");
  return [...options.values()];
}

export function completeYaml(
  text: string,
  pos: number,
  explicit: boolean,
): CompletionResult | null {
  const cursor = cursorAt(text, pos, explicit);
  if (!cursor) return null;
  try {
    const source = parseSource(cursor.probe);
    const workers = new Set<string>();
    const stages = new Set<string>();
    let suggest: () => Completion[] = () => [];
    visitFactory(source, {
      key(key, map, schema, ctx) {
        if (ctx.role === "blueprintStages") stages.add(String(key.value));
        if (!cursor.matches(key) || ctx.extension) return;
        // A list item such as "- git" looks like a potential key until
        // the schema tells us whether the list holds strings or mappings.
        suggest =
          schema.type === "string"
            ? () => values(cursor, source, schema, ctx, workers)
            : () => fields(cursor, map, schema, ctx, stages);
      },
      value(node, schema, ctx) {
        if (!schema.type && !schema.oneOf) return;
        if (cursor.matches(node)) suggest = () => values(cursor, source, schema, ctx, workers);
        else if (ctx.field === "worker" && typeof node.value === "string") workers.add(node.value);
      },
    });
    // Include workers and stage IDs declared after the cursor.
    const options = suggest();
    return options.length
      ? { from: cursor.from, to: cursor.to, options, validFor: /^[\w.-]*$/ }
      : null;
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
}
