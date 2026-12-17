import { rootSchema, resolve, variant, refName, type Schema } from "../yaml/schema";
import { fieldHelp, type FieldContext, type Help } from "../yaml/tokens";

const placeholders: Record<string, string> = {
  stages: "<stage>",
  staffing: "<stage>",
  workers: "<worker>",
  params: "<stage>",
  gateOverrides: "<stage>",
  gates: "<gate>",
  mcpServers: "<server>",
  env: "<variable>",
  headers: "<header>",
};

// Enumerate structural paths once. A nested stages map repeats the same stage
// schema, so its children are documented at blueprint.stages.<stage>.
function fields() {
  const entries: Help[] = [];
  function walk(schema: Schema, ctx: FieldContext) {
    const array = variant(schema, "array");
    if (array.items) walk(resolve(array.items), { ...ctx, path: ctx.path + "[]" });
    const parent = variant(schema, "object");
    const keys = Object.keys(parent.properties ?? {});
    if (typeof parent.additionalProperties === "object")
      keys.push(placeholders[ctx.field] ?? "<name>");
    for (const name of keys) {
      const path = ctx.path ? ctx.path + "." + name : name;
      const child = fieldHelp(ctx, parent, name, path);
      entries.push(child.help);
      const role = refName(child.schema) ?? "";
      if (ctx.role === "blueprintStage" && role === "blueprintStages") continue;
      walk(child.schema, {
        path,
        field: name,
        role,
        extension: false,
        entry: ctx.entry || role === "blueprintStart",
      });
    }
  }
  walk(rootSchema(), { field: "", role: "", path: "", extension: false, entry: false });
  return entries;
}
export const reference = fields();
