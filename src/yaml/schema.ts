import legacyFactory from "../spec/v0.1/factory.schema.json";
import common from "../spec/common.schema.json";
import factory from "../spec/factory.schema.json";
import { warpSchema } from "../factory";

// Only the structural keywords used by factory.yaml are needed here. Ajv remains
// responsible for validation, including conditionals and cross-field constraints.
export type Schema = {
  $ref?: string;
  type?: string | string[];
  description?: string;
  examples?: string[];
  default?: boolean | string;
  const?: string | { text: string };
  enum?: (string | null)[];
  required?: string[];
  properties?: Record<string, Schema>;
  additionalProperties?: boolean | Schema;
  patternProperties?: Record<string, Schema>;
  items?: Schema;
  oneOf?: Schema[];
  minItems?: number;
  uniqueItems?: boolean;
};
export function rootSchema(version?: unknown): Schema {
  return version === "v1alpha1" ? warpSchema : version === "0.1" ? legacyFactory : factory;
}
const definitions: Record<string, Schema> = { ...factory.$defs, ...common.$defs };
const harness = common.$defs.harnessCommon;
// harnessDefault refines the shared harness with an allOf. Its model and type
// are mandatory and have different null semantics from worker overrides.
definitions.harnessDefault = {
  ...harness,
  description: common.$defs.harnessDefault.description,
  required: common.$defs.harnessDefault.allOf.flatMap((rule) => rule.required ?? []),
  properties: {
    ...harness.properties,
    type: {
      type: "string",
      examples: harness.properties.type.examples,
      description: "Identifier of the agent harness used to run workers.",
    },
    model: {
      type: "string",
      description:
        "Model used by this harness. An empty string selects the environment default where supported.",
    },
    reasoningLevel: {
      type: ["string", "null"],
      description: "Reasoning effort supported by the selected harness and model.",
    },
  },
};
const legacyDefinitions: Record<string, Schema> = { ...definitions, ...legacyFactory.$defs };
export const refName = (schema: Schema) => schema.$ref?.split("$defs/")[1];
export function resolve(schema: Schema, legacy = false): Schema {
  const name = refName(schema);
  if (!name) return schema;
  const [definition, child] = name.split("/");
  const base = (legacy ? legacyDefinitions : definitions)[definition];
  const target = resolve(child === "items" ? (base.items ?? {}) : base, legacy);
  return { ...target, ...schema };
}
export function describeType(schema: Schema): string {
  if (!schema.type && schema.oneOf)
    return schema.oneOf.map((branch) => describeType(resolve(branch))).join(" | ");
  return Array.isArray(schema.type) ? schema.type.join(" | ") : (schema.type ?? "any");
}
export function constraint(schema: Schema) {
  if (schema.const) return "Must be " + JSON.stringify(schema.const);
  if (schema.enum) return "Allowed values · " + schema.enum.join(", ");
  if (schema.default !== undefined) return "Default · " + String(schema.default);
  if (schema.examples) return "Examples · " + schema.examples.join(", ");
  if (schema.required?.length) return "Required fields · " + schema.required.join(", ");
  if (schema.uniqueItems) return "Entries must be unique.";
  if (schema.minItems) return "At least one entry is required.";
}
export function variant(schema: Schema, kind: string): Schema {
  for (const branch of schema.oneOf ?? []) {
    const option = variant(resolve(branch), kind);
    if (option.type === kind) return option;
  }
  return schema;
}

export const supplemental: Record<string, string> = {
  "scorerDefaults.model":
    "Model used by scorers. Scorers have their own model defaults, independent of workers.",
  "cloudProviders.aws.roleArn": "Amazon Resource Name of the AWS role a worker run can assume.",
  "cloudProviders.gcp.serviceAccountEmail":
    "Email address of the Google service account to impersonate.",
  "cloudProviders.gcp.workloadIdentityFederationPoolId":
    "ID of the Google Cloud workload identity pool used for federation.",
  "cloudProviders.gcp.workloadIdentityFederationProviderId":
    "ID of the identity provider in the configured workload identity pool.",
  "cloudProviders.gcp": "Google Cloud identity settings for worker runs.",
  "cloudProviders.aws": "AWS identity settings for worker runs.",
};
export const studioFields: Record<string, Schema> = {
  "x-studio-icon": {
    type: "string",
    description:
      "Custom stage illustration in Factory Studio. Choose Auto in the stage editor to infer it from the stage ID.",
    examples: ["rocket", "shield", "inbox"],
  },
  "x-studio-offset": {
    type: "object",
    description:
      "Stage position relative to the automatic canvas layout. Reset layout removes this offset.",
    properties: {
      x: {
        type: "number",
        description: "Horizontal offset in canvas pixels. Positive values move the stage right.",
      },
      y: {
        type: "number",
        description: "Vertical offset in canvas pixels. Positive values move the stage down.",
      },
    },
  },
};
