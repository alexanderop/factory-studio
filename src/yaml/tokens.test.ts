import { describe, expect, it } from "vitest";
import { feature, nested } from "../examples";
import { validate } from "../factory";
import catalog from "../warp/catalog.json";
import { tokensFor } from "./tokens";

function inspect(text: string) {
  const tokens = tokensFor(text);
  return (path: string, kind?: string) => {
    const entry = tokens.find((t) => t.help.path === path && (!kind || kind === t.kind));
    if (!entry) throw new Error("Missing token " + path + " " + kind);
    return { ...entry.help, source: text.slice(entry.from, entry.to) };
  };
}
const full = `schemaVersion: "0.1"
name: Test
description: >- # summary
  Build and
  review changes.
repositories: [{owner: team, name: api, codeForge: github, deferred: true}]
codeForges: [github, gitlab]
secrets: [TOOLS]
integrations: [{type: slack}]
cloudProviders:
  gcp:
    projectNumber: "0123"
    serviceAccountEmail: factory@example.org
    workloadIdentityFederationPoolId: pool
    workloadIdentityFederationProviderId: provider
  aws: {roleArn: role}
networkPolicy: {allowedHosts: [docs.example.org], deniedHosts: [other.example.org]}
mcpServers:
  local: {command: run, args: [abc], env: {to: here}}
  remote: {url: https://example.org, headers: {Accept: json}}
workerDefaults:
  harness:
    type: codex
    model: auto
    reasoningLevel: medium
    auth: {source: secret, secretName: TOOLS}
  runner: linux
  secrets: [TOOLS]
  mcpServers: {}
scorerDefaults: {model: auto, runner: null, secrets: [], mcpServers: {}}
x-vendor:
  worker: {to: 7}
blueprint:
  worker: foreman
  start: {to: [{stage: build, when: Ready}]}
  stages:
    build:
      x-studio-icon: rocket
      x-studio-offset: {x: 2, y: -3}
      displayName: Build
      description: Set up
      worker: builder
      inputs: context
      outputs: changes
      prompt: {file: stages/build.md}
      gates:
        verify: {when: Needed, prompt: Ready?, outputs: Yes or no}
      to: end
`;
describe("factory.yaml language support", () => {
  it("describes every property in the extended factory fixture", () => {
    expect(validate(full).issues).toEqual([]);
    const tokens = tokensFor(full);
    for (const token of tokens) {
      expect(token.help.status, token.help.path).not.toBe("Unknown");
      expect(token.help.description, token.help.path).not.toContain(
        "Value in the factory configuration.",
      );
    }
    const lookup = inspect(full);
    expect(lookup("description", "block").source).toBe(">-");
    expect(lookup("description", "string").source.trim()).toBe("Build and\n  review changes.");
    expect(lookup("blueprint.stages.build").type).toBe("object");
    expect(lookup("blueprint.stages.build.prompt").type).toBe("string | object");
    expect(lookup("mcpServers.local").type).toBe("object");
    expect(lookup("cloudProviders.gcp.projectNumber").description).toContain("GCP");
    expect(lookup("secrets[0]").description).toContain("secret");
    expect(lookup("repositories[0].name").description).not.toEqual(lookup("name").description);
    expect(lookup("repositories[0].deferred", "boolean").detail).toContain("false");
    expect(lookup("workerDefaults.harness.type").status).toBe("Required");
    expect(lookup("workerDefaults.harness.auth.source", "constant").detail).toContain(
      "environment",
    );
    expect(lookup("workerDefaults.harness.auth.secretName").status).toBe("Conditional");
    expect(lookup("mcpServers.local.env.to", "string").description).toContain(
      "Environment variable",
    );
    expect(lookup("scorerDefaults.runner", "null").source).toBe("null");
    expect(lookup("x-vendor.worker.to", "number").status).toBe("Extension");
    expect(lookup("blueprint.stages.build.x-studio-offset.y", "number").source).toBe("-3");
    expect(lookup("blueprint.stages.build.prompt.file", "resource").source).toBe("stages/build.md");
    expect(lookup("blueprint.stages.build.gates.verify.prompt").description).toContain(
      "human reviewer",
    );
    expect(lookup("blueprint.stages.build.gates.verify.when").description).toContain("gate");
    expect(lookup("blueprint.start.to[0].when").description).toContain("condition");
    expect(lookup("blueprint.start.to[0].stage", "reference").target?.pos).toBe(
      full.indexOf("build:"),
    );
  });
  it("resolves links in the correct scope including transitions out of nested stages", () => {
    const lookup = inspect(nested);
    expect(lookup("blueprint.stages.verify.start.to", "reference").target?.pos).toBe(
      nested.indexOf("test:"),
    );
    expect(lookup("blueprint.stages.verify.to", "reference").target?.pos).toBe(
      nested.indexOf("release:"),
    );
    expect(
      inspect(nested.replace("to: test", "to: release"))(
        "blueprint.stages.verify.start.to",
        "reference",
      ).target,
    ).toBeUndefined();
  });
  it("keeps dynamic keys, quoted scalars and aliases distinct", () => {
    const lookup = inspect(
      feature
        .replace("worker: planner", "worker: &id 'planner'")
        .replace("worker: developer", "worker: *id"),
    );
    expect(lookup("blueprint.stages.plan", "definition").status).toBe("Stage");
    expect(lookup("blueprint.stages.plan.worker", "worker").source).toBe("'planner'");
    expect(lookup("blueprint.stages.implement.worker", "alias").source).toBe("*id");
  });
  it("retains help during incomplete edits and labels invalid keys without changing validation", () => {
    const broken = 'name: hello\n"alias": Hello\nconstructor: value\nworkerDefaults: {model: ';
    expect(validate(broken).issues.length).toBeGreaterThan(0);
    const lookup = inspect(broken);
    expect(lookup("alias", "unknown").source).toBe('"alias"');
    expect(lookup("constructor").status).toBe("Unknown");
    expect(lookup("workerDefaults.model").status).toBe("Conditional");
  });
  it("recognizes Warp compatibility fields and all example transitions", () => {
    for (const item of catalog.items) {
      const tokens = tokensFor(item.text);
      expect(
        tokens.filter((t) => t.kind === "unknown"),
        item.id,
      ).toEqual([]);
      expect(
        tokens.filter((t) => t.kind === "reference" && !t.help.target),
        item.id,
      ).toEqual([]);
      expect(tokens.find((t) => t.help.name === "schemaVersion")?.help.detail).toContain(
        "v1alpha1",
      );
    }
  });
});
