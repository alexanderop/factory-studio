import { describe, expect, it } from "vitest";
import { nested, feature } from "../examples";
import { completeYaml } from "./completion";

function at(source: string, explicit = true) {
  const pos = source.indexOf("¦");
  return completeYaml(source.replace("¦", ""), pos, explicit);
}
function labels(source: string, explicit = true) {
  return at(source, explicit)?.options.map((option) => option.label) ?? [];
}
function apply(source: string, label: string) {
  const result = at(source)!;
  const option = result.options.find((option) => option.label === label)!;
  const text = source.replace("¦", "");
  return text.slice(0, result.from) + String(option.apply) + text.slice(result.to);
}

describe("factory completions", () => {
  it("offers a starter and missing fields, including fields defined after the cursor", () => {
    expect(labels("¦")).toContain("factory");
    expect(labels("na¦", false)).toContain("name");
    const names = labels('schemaVersion: "0.1"\nwo¦\nname: Test');
    expect(names).toContain("workerDefaults");
    for (const key of ["factory", "name", "schemaVersion", "alias"])
      expect(names).not.toContain(key);
    expect(labels("schemaVersion: v1alpha1\n¦")).toContain("alias");
    expect(labels("schemaVersion: v1alpha1\nworkerDefaults:\n  ¦")).toContain("workerHost");
  });
  it("preserves values, existing quotes, whitespace and partial suffixes", () => {
    expect(apply("sche¦ma: '0.1' # v", "schemaVersion")).toBe("schemaVersion: '0.1' # v");
    expect(apply("schemaVersion: ¦", "0.1")).toBe('schemaVersion: "0.1"');
    expect(apply("schemaVersion:¦", "0.1")).toBe('schemaVersion: "0.1"');
    expect(apply("schemaVersion: '0.¦'", "0.1")).toBe("schemaVersion: '0.1'");
    expect(apply('schemaVersion: "0.¦', "0.1")).toBe('schemaVersion: "0.1"');
    expect(apply("repositories: [{owner: org, de¦}]", "deferred")).toBe(
      "repositories: [{owner: org, deferred: }]",
    );
  });
  it("resolves list items, variants, references, booleans and examples", () => {
    expect(labels("repositories:\n  - na¦")).toContain("owner");
    expect(labels("repositories:\n  - deferred: ¦", false)).toEqual(["true", "false"]);
    expect(labels("codeForges:\n  - gi¦")).toContain("github");
    expect(labels("codeForges: [github, git¦]")).toContain("gitlab");
    expect(labels("codeForges: [gitlab]\nrepositories: [{codeForge: ¦}]")).toEqual(["gitlab"]);
    expect(labels("workerDefaults: {harness: {type: ¦}}")).toContain("codex");
    expect(labels("workerDefaults:\n  harness:\n    auth:\n      source: ¦")).toEqual([
      "secret",
      "environment",
    ]);
    expect(labels("secrets: [TOOLS]\nworkerDefaults: {harness: {auth: {secretName: ¦}}}")).toEqual([
      "TOOLS",
    ]);
    expect(labels("blueprint:\n  stages:\n    build:\n      prompt:\n        fi¦")).toEqual([
      "file",
    ]);
    expect(labels("blueprint:\n  stages:\n    build:\n      x-studio-icon: ¦")).toContain("rocket");
  });
  it("filters conflicts and repeated fields", () => {
    expect(labels("workerDefaults:\n  model: test\n  ¦")).not.toContain("harness");
    expect(labels("workerDefaults: {harness: {auth: {source: environment, ¦}}}")).toEqual([]);
    expect(labels("mcpServers:\n  local:\n    command: test\n    ¦")).toEqual(["args", "env"]);
    const stage = labels("blueprint:\n  stages:\n    foo:\n      ¦\n      prompt: Test");
    expect(stage).toContain("gates");
    for (const k of ["prompt", "stages", "start"]) expect(stage).not.toContain(k);
  });
  it("completes references within the correct scope even with later declarations", () => {
    expect(labels(nested.replace("to: verify", "to: ¦"))).toEqual(["verify", "release"]);
    expect(labels(nested.replace("to: test", "to: ¦"))).toEqual(["test", "audit"]);
    expect(labels(nested.replace("to: audit", "to: ¦"))).toEqual(["test", "audit", "end"]);
    expect(labels(nested.replace("to: release", "to: ¦"))).toEqual(["verify", "release", "end"]);
    expect(labels(feature.replace("stage: plan", "stage: ¦"))).toEqual([
      "triage",
      "plan",
      "implement",
      "review",
      "ship",
      "end",
    ]);
    expect(labels(nested.replace("to: test", "to: [{stage: ¦, when: Always}]"))).toEqual([
      "test",
      "audit",
    ]);
    expect(apply("blueprint:\n  start: {to: ¦}\n  stages:\n    'true': {}", "true")).toContain(
      'to: "true"',
    );
  });
  it("finds workers and runners in this factory and its bundled files", () => {
    const names = labels(nested.replace("worker: tester", "worker: ¦"));
    expect(names).toContain("qa");
    expect(names).not.toContain("foreman");
    const warp = "schemaVersion: v1alpha1\nname: single-repo-quickstart\n";
    expect(labels(warp + "workerDefaults:\n  runner: ¦")).toContain("linux-small");
    expect(labels(warp + "blueprint:\n  worker: ¦")).toContain("implementer");
  });
  it("does not interrupt typing prompts, comments, indentation or arbitrary data", () => {
    for (const text of [
      "# sc¦",
      "name: Test # wo¦",
      "description: |\n  worker¦",
      "description: hello ¦",
      "x-custom: {worker: ¦}",
      "mcpServers: {envtest: {env: {worker: ¦}}}",
      feature.replace("Write code and run tests.", "do¦"),
      "blueprint:\n  stages:\n    test:\n      prompt: >\n        to: ¦",
    ])
      expect(labels(text), text).toEqual([]);
    expect(labels("workerDefaults:\n  ¦", false)).toEqual([]);
    expect(labels("schemaVersion:¦", false)).toEqual([]);
  });
});

describe("versioned completions", () => {
  it("offers current hook settings and preserves legacy boundaries", () => {
    expect(apply("schemaVersion: ¦", "0.2.0")).toBe('schemaVersion: "0.2.0"');
    for (const version of ['"0.1"', "v1alpha1"]) {
      const prefix = "schemaVersion: " + version + "\n";
      expect(labels(prefix + "¦")).not.toContain("hooks");
      expect(labels(prefix + "workerDefaults:\n  ¦")).not.toContain("hooks");
      expect(labels(prefix + "blueprint:\n  stages:\n    build:\n      ¦")).not.toContain(
        "extends",
      );
    }
    expect(labels("workerDefaults:\n  ¦")).toContain("hooks");
    expect(labels("hooks:\n  - repository: {¦}")).toContain("owner");
    expect(labels("hooks:\n  - onAsk: ¦")).toEqual(["deny", "fail_run"]);
    expect(labels("hooks:\n  - format: ¦")).toContain("cursor");
  });
  it("separates imported and inline fields", () => {
    expect(labels("blueprint:\n  extends: ¦")).toContain("warp/core@^1");
    const keys = labels("blueprint:\n  stages:\n    build:\n      extends: warp/core@^1\n      ¦");
    for (const key of ["params", "staffing", "workers", "gateOverrides", "to"])
      expect(keys).toContain(key);
    for (const key of ["worker", "prompt", "start", "stages"]) expect(keys).not.toContain(key);
    expect(labels("blueprint:\n  worker: foreman\n  ¦")).not.toContain("extends");
  });
});
