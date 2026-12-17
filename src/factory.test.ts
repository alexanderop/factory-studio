import { describe, expect, it } from "vitest";
import { blank, engineering, feature, nested } from "./examples";
import { validate } from "./factory";
import { insertStage, insertionPoints, removeStage, updateStage } from "./edits";
import { advance, describe as current, start } from "./simulation";
function read(text: string) {
  const report = validate(text);
  expect(report.issues).toEqual([]);
  if (!report.data?.blueprint || "extends" in report.data.blueprint)
    throw new Error("Missing workflow");
  return report.data.blueprint;
}
describe("factory.yaml", () => {
  it("accepts a document without a blueprint and x- extensions", () => {
    expect(validate(blank + "x-owner: studio").data?.name).toBe("Untitled factory");
  });
  it.each([
    [feature + "name: Second", "unique"],
    [feature.replace('"0.2.0"', "0.1"), "string"],
    [feature + "typo: 1", "Unknown field"],
    [feature.replace("to: triage", "to: end"), "sibling"],
    [feature.replace("to: end", "to: plan"), "No path"],
    [feature.replace("to: review", "to: missing"), "missing"],
    [nested.replace("release:", "test:"), "globally unique"],
    [nested.replace("worker: tester", "worker: foreman"), "ancestor"],
    [nested.replace("worker: qa", "worker: foreman"), "Circular"],
    [feature.replace("repositories:", "codeForges: [github, gitlab]\nrepositories:"), "codeForge"],
  ])("reports invalid factories with a source line (%#)", (yaml, reason) => {
    const { data, issues } = validate(yaml);
    expect(data).toBeUndefined();
    expect(issues.some((i) => i.message.includes(reason) && i.line >= 1)).toBe(true);
  });
  it("guards against duplicate workers being confused with duplicate stages", () => {
    read(feature.replace("worker: planner", "worker: developer"));
  });
  it("can edit one branch without rewiring its sibling", () => {
    const text = "# Keep my comment\n" + feature + "x-extra: test\n";
    const point = insertionPoints(read(text)).find((e) => e.when === "Quick fix");
    const added = insertStage(text, [], "test", "dev", "Test it.", point);
    expect(read(added).stages.triage.to).toEqual([
      { stage: "plan", when: "Feature request" },
      { stage: "test", when: "Quick fix" },
    ]);
    expect(read(added).stages.test.to).toBe("implement");
    const modified = updateStage(added, [], "test", { worker: "tester", to: "implement" });
    expect(read(modified).stages.test.worker).toBe("tester");
    const removed = removeStage(modified, [], read(modified), "test");
    expect(removed).toContain("# Keep my comment");
    expect(removed).toContain("x-extra: test");
    expect(read(removed)).toEqual(read(text));
  });
  it("adds a stage to a nested scope", () => {
    const s = read(nested).stages.verify;
    if (!s.stages || !s.start) throw new Error("Missing nested scope");
    const point = insertionPoints({ ...s, start: s.start, stages: s.stages })[0];
    const added = insertStage(nested, ["verify"], "test2", "tester", "Do something", point);
    expect(read(added).stages.verify.start?.to).toBe("test2");
  });
});
describe("simulation", () => {
  it("can skip research, retry a failed build and return from Work for signoff", () => {
    const data = validate(engineering).data;
    if (!data) throw new Error("Invalid Engineering review starter");
    let run = start();
    const step = (answer?: string) => {
      run = advance(data, run, answer);
      return run.node;
    };
    expect(step("work")).toBe("work");
    expect([step(), step(), step(), step()]).toEqual(["start", "design", "build", "checks"]);
    expect(step("build")).toBe("build");
    expect([step(), step("end"), step(), step()]).toEqual(["checks", "end", "work", "review"]);
    expect(current(data, run).gate?.[0]).toBe("signoff");
    step("Approve");
    expect(step("end")).toBe("end");
    expect(current(data, run).done).toBe(true);
  });
  it("resolves ordered gates and waits for a decision on each conditional path", () => {
    const data = validate(feature).data;
    if (!data) throw new Error("Invalid factory");
    const triage = advance(data, start());
    expect(advance(data, triage)).toBe(triage);
    const review = advance(data, advance(data, triage, "implement"));
    expect(advance(data, review)).toBe(review);
    expect(current(data, review).gate?.[0]).toBe("approval");
    const answered = advance(data, review, "Rejected");
    expect(advance(data, answered, "implement").node).toBe("implement");
  });
  it("enters and leaves nested scopes and stops at the outer end", () => {
    const data = validate(nested).data;
    if (!data) throw new Error("Invalid factory");
    let run = start();
    const nodes = [run.node];
    for (let i = 0; i < 20 && !current(data, run).done; i++) {
      run = advance(data, run);
      nodes.push(run.node);
    }
    expect(nodes).toEqual([
      "start",
      "verify",
      "start",
      "test",
      "audit",
      "end",
      "verify",
      "release",
      "end",
    ]);
    expect(current(data, run).done).toBe(true);
  });
});
