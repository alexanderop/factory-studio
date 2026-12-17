import { describe, expect, it } from "vitest";
import { releaseDemo } from "./examples/extensionDemo";
import { currentExamples } from "./examples/current";
import { blank, feature } from "./examples";
import { scopeAt, validate } from "./factory";
import { advance, describe as step, start } from "./simulation";
import { tokensFor } from "./yaml/tokens";
import { reference } from "./guide/reference";

const [hooks, stage, shared] = currentExamples.map((item) => item.text);
const legacy = (text: string) => text.replace('"0.2.0"', '"0.1"');

describe("Open Factory Spec 0.2.0", () => {
  it.each(currentExamples)(
    "validates and highlights $name only in the current profile",
    ({ text, name }) => {
      expect(validate(text).issues).toEqual([]);
      expect(validate(text).data?.name).toBe(name);
      expect(tokensFor(text).filter((token) => token.kind === "unknown")).toEqual([]);
      expect(validate(legacy(text)).data).toBeUndefined();
      expect(validate(text.replace('"0.2.0"', "v1alpha1")).data).toBeUndefined();
    },
  );

  it("applies edited overrides and inherits omitted values in the release notes demo", () => {
    const source = currentExamples.find((item) => item.id === "extend-release-notes");
    if (!source) throw Error("Missing extension example");
    const factory = validate(source.text.replace("docs-editor", "release-manager")).data;
    if (!factory?.blueprint || !("extends" in factory.blueprint)) throw Error("Expected an import");
    const demo = releaseDemo(factory);
    if (!demo) throw Error("Missing release demo");
    const expanded = validate(demo.text).data;
    if (!expanded) throw Error("Invalid expansion");
    const scope = scopeAt(expanded, []);
    expect(scope?.stages.review.worker).toBe("release-manager");
    expect(scope?.stages.review.gates?.signoff).toEqual({
      prompt: demo.question,
      outputs: "Approve or revise.",
    });
    expect(scope?.stages.draft.to).toBe("review");
    const original = releaseDemo({ ...factory, blueprint: { extends: factory.blueprint.extends } });
    expect(original?.worker).toBe("foreman");
    expect(original?.question).toBe("Can we publish these notes?");
    expect(releaseDemo({ ...factory, blueprint: { extends: "warp/core@^1" } })).toBeUndefined();
    expect(
      releaseDemo({
        ...factory,
        blueprint: { ...factory.blueprint, staffing: { unknown: "other" } },
      }),
    ).toBeUndefined();
    expect(
      releaseDemo({
        ...factory,
        blueprint: { ...factory.blueprint, gateOverrides: { review: { signoff: null } } },
      }),
    ).toBeUndefined();
  });

  it("uses the declared schema and rejects unsupported versions", () => {
    expect(validate(legacy(feature)).issues).toEqual([]);
    expect(validate(blank.replace("0.2.0", "0.2")).issues[0]).toMatchObject({
      line: 1,
      message: expect.stringContaining("Unsupported version"),
    });
    expect(validate(legacy(blank) + "hooks: []").issues[0].message).toContain("Unknown field");
  });

  it("explains how to enable new fields without suggesting upgrades for typos", () => {
    for (const text of [hooks, stage, shared]) {
      expect(
        validate(legacy(text)).issues.some((issue) =>
          issue.message.includes('Set schemaVersion to "0.2.0"'),
        ),
      ).toBe(true);
    }
    expect(validate(legacy(blank) + "hookz: []").issues[0].message).toBe("hookz · Unknown field");
    expect(
      tokensFor(legacy(blank)).find((t) => t.help.path === "schemaVersion")?.help.detail,
    ).toContain('Use "0.1" in quotes');
    for (const path of [
      "hooks",
      "workerDefaults.hooks",
      "blueprint.extends",
      "blueprint.stages.<stage>.extends",
      "blueprint.workers",
      "blueprint.params",
      "blueprint.staffing",
      "blueprint.gateOverrides",
    ]) {
      expect(reference.find((f) => f.path === path)?.detail, path).toContain("New in 0.2.0");
    }
  });

  it.each([
    [hooks.replace("path: .cursor", "path: ../outside"), "relative"],
    [hooks.replace("path: .cursor", "path: /outside"), "relative"],
    [hooks.replace("path: /opt", "path: opt"), "absolute"],
    [hooks.replace("name: storefront }", "name: missing }"), "attached"],
    [hooks.replace("onAsk: deny", "onAsk: allow"), "onAsk"],
    [hooks.replace("strict: true", "allowDeferred: true"), "repository"],
    [stage.replace("warp/core/task-worker@1.0.0", "warp/core/task-worker"), "local worker"],
    [shared.replace("accessibility-reviewer", "warp/invalid@latest"), "local worker"],
    [stage.replace("to: verify", "to: missing"), "sibling"],
    [stage.replace("extends: warp/core@^1", "extends: warp/core"), "extends"],
    [
      stage.replace("extends: warp/core@^1", "extends: warp/core@^1\n      worker: local"),
      "worker",
    ],
    [
      shared.replace("extends: warp/core@^1", "extends: warp/core@^1\n  start: {to: local}"),
      "start",
    ],
    [feature.replace("worker: foreman", "worker: foreman\n  staffing: {plan: dev}"), "staffing"],
  ])("rejects invalid hooks or imports (%#)", (text, message) => {
    expect(
      validate(text).issues.some((issue) => issue.line > 1 && issue.message.includes(message)),
    ).toBe(true);
  });

  it("requires a forge only when a hook repository is ambiguous", () => {
    const text =
      blank.replace(
        "repositories: []",
        "codeForges: [github, gitlab]\nrepositories:\n  - { owner: team, name: api, codeForge: github }\n  - { owner: team, name: api, codeForge: gitlab }",
      ) +
      "hooks:\n  - format: cursor\n    path: .cursor\n    repository: { owner: team, name: api }";
    expect(validate(text).issues[0].message).toContain("ambiguous");
    expect(validate(text.replace("name: api }", "name: api, codeForge: github }")).issues).toEqual(
      [],
    );
  });

  it("keeps an imported root separate from an editable inline scope", () => {
    const data = validate(shared).data;
    if (!data) throw Error("Missing shared blueprint");
    expect(scopeAt(data, [])).toBeUndefined();
    expect(data.blueprint).toMatchObject({
      extends: "warp/core@^1",
      staffing: { review: "accessibility-reviewer" },
    });
  });

  it("waits at a shared scope and resumes at its local exit", () => {
    const data = validate(stage).data;
    if (!data) throw Error("Missing workflow");
    const run = advance(data, advance(data, start()));
    expect(step(data, run).imported).toBe("warp/core@^1");
    expect(advance(data, run)).toBe(run);
    const returned = advance(data, run, "return");
    expect(advance(data, returned).node).toBe("verify");
  });

  it("links hook fields and import settings into the guide", () => {
    const paths = reference.map((help) => help.path);
    expect(paths).toContain("hooks[].repository.owner");
    expect(paths).toContain("workerDefaults.hooks[].allowDeferred");
    expect(paths).toContain("blueprint.stages.<stage>.extends");
    expect(paths).toContain("blueprint.gateOverrides.<stage>.<name>.prompt");
  });
});
