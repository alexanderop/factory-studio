import { Command } from "@effect/ui";
import { Effect, Schema } from "effect";
import { type Model, Msg } from "../model";
import { exampleArt } from "../art";
import { type H, art, icon, tool } from "../view";
import { currentExamples } from "../examples/current";
import catalog from "./catalog.json";
import sketchcastYaml from "../examples/sketchcast.yaml?raw";
import { brand, featureFiles, triggerGroups, type Example, type Companion } from "./triggers";
export { findExample } from "./triggers";

function providerMark(h: H, provider: string) {
  const { name, src } = brand(provider);
  return src
    ? h.img.class("provider-logo", "provider-" + provider).attrs({ src, alt: name, title: name })
    : art(h, "bolt");
}
function sourceMarks(h: H, item: Example) {
  const providers = [
    ...new Set(
      item.files.flatMap((file) => file.automation?.triggers.map((t) => t.provider) ?? []),
    ),
  ];
  return (
    providers.length > 0 &&
    h.span.class("source-marks").children(providers.map((p) => providerMark(h, p)))
  );
}
const source =
  "https://github.com/warpdotdev/warp-factory-examples/tree/" + catalog.revision + "/examples";
// Keep Studio examples separate from the generated Warp catalog and companion files.
export const sketchcast: Example = {
  id: "sketchcast",
  name: "sketchcast",
  description:
    "Turn a GitHub issue into a pull request with a proof video. Compare the bug fix, feature and refactoring playbooks.",
  stages: 18,
  text: sketchcastYaml,
  files: [],
};
const examples: Example[] = [...currentExamples, sketchcast, ...catalog.items];
const isCurrent = (item: Example) => currentExamples.some((example) => example.id === item.id);
const isBlueprint = (item: Example) => item.stages > 0 || isCurrent(item);

const names: Record<string, string> = {
  sketchcast: "Sketchcast",
  "sdlc-issue-to-pr": "SDLC issue to PR",
  "warp-default-blueprint": "Warp default blueprint",
  "product-change-implementation": "Product change implementation",
  "single-repo-quickstart": "Single-repo quickstart",
  "slack-to-pr": "Slack to PR",
  "linear-to-pr": "Linear to PR",
  "jira-to-pr": "Jira to PR",
  "github-assigned-issue": "GitHub assigned issue",
  "github-skill": "GitHub skill",
  "blueprint-linear": "Linear blueprint",
  "blueprint-human-gate": "Human gate",
  "blueprint-revision-loop": "Revision loop",
  "poteto-factory": "Poteto Factory",
  "code-review-only": "Code review only",
  "ui-verification": "UI verification",
  "common-automations": "Common automations",
  "cve-remediation": "CVE remediation",
  "pqc-migration": "PQC migration",
  "monorepo-product": "Monorepo product",
  "related-services": "Related services",
  "multi-harness": "Multi-harness",
  "self-hosted-worker": "Self-hosted worker",
};
export const displayName = (item: Example) => names[item.id] ?? item.name;
const workers = (item: Example) => item.files.filter((f) => f.name.endsWith("/worker.md"));
const automations = (item: Example) => item.files.filter((f) => f.name.endsWith("/automation.md"));
const plural = (n: number, word: string) => n + " " + word + (n === 1 ? "" : "s");
const link = (h: H, url: string, label: string) =>
  h.a
    .attrs({ href: url, target: "_blank", rel: "noreferrer" })
    .children(label, icon(h, "ArrowUpRight"));
const close = (h: H) => tool(h, "X", "Close", Msg.CloseLibrary());
export function gallery(h: H, m: Model) {
  const query = m.query.toLowerCase().trim().split(/\s+/);
  const items = examples.filter((item) => {
    const text = [
      displayName(item),
      item.id,
      item.description,
      isCurrent(item) ? "Open Factory Spec 0.2.0 " + item.text : "",
      item === sketchcast ? "Open Factory Spec 0.1 bug-fix rework" : "",
      ...item.files.map((f) => f.name + " " + f.detail),
    ]
      .join(" ")
      .toLowerCase();
    return (
      (m.filter === "All" || isBlueprint(item) === (m.filter === "Blueprints")) &&
      query.every((q) => text.includes(q))
    );
  });
  return h.dialog
    .modal(true)
    .class("library")
    .attr("aria-label", "Factory examples")
    .on("cancel", Msg.CloseLibrary())
    .children(
      h.div
        .class("dialog-head")
        .children(
          icon(h, "Library"),
          h.strong("Factory examples"),
          h.span.class("count").children(String(examples.length)),
          h.div.class("grow"),
          close(h),
        ),
      h.div.class("filters").children(
        h.label.class("find").children(
          icon(h, "Search"),
          h.input
            .attrs({
              type: "search",
              placeholder: "Search factories, workers, integrations…",
              "aria-label": "Search examples",
            })
            .value(m.query)
            .on("input", ({ value }) => Msg.Search({ query: value })),
        ),
        h.div.class("segments").children(
          ["All", "Blueprints", "Dynamic"].map((filter) =>
            h.button
              .attr("aria-pressed", String(m.filter === filter))
              .on("click", Msg.Filter({ filter }))
              .children(filter),
          ),
        ),
      ),
      h.div.class("examples-grid").children(
        !items.length && h.p("No matching factories. Try another search or filter."),
        items.map((item) =>
          h.button
            .class("example-card", isBlueprint(item) ? "blueprint-card" : "dynamic-card")
            .attr("aria-label", displayName(item))
            .on("click", Msg.Replace({ text: item.text }))
            .children(
              h.span
                .class("example-heading")
                .children(
                  art(h, exampleArt[item.id] ?? "factory"),
                  h.strong(displayName(item)),
                  h.span.class("grow"),
                  icon(h, m.text === item.text ? "Check" : "ArrowRight"),
                ),
              h.span.class("summary").children(item.description),
              h.span
                .class("stats")
                .children(
                  sourceMarks(h, item),
                  h.span(
                    item.stages
                      ? plural(item.stages, "stage")
                      : isCurrent(item)
                        ? "Imported"
                        : "Dynamic",
                  ),
                  " · ",
                  isCurrent(item)
                    ? "Open Factory Spec 0.2.0"
                    : item === sketchcast
                      ? "3 playbooks · Open Factory Spec 0.1"
                      : plural(workers(item).length, "worker"),
                  automations(item).length > 0 &&
                    " · " + plural(automations(item).length, "automation"),
                ),
            ),
        ),
      ),
      h.div
        .class("library-footer")
        .children(
          h.span("Opens an editable copy. Undo returns to your previous YAML."),
          link(h, source, "Warp examples on GitHub"),
        ),
    );
}
export const ReadCompanion = Command.make(
  "ReadCompanion",
  { args: { name: Schema.String, index: Schema.Number } },
  ({ name, index }) =>
    Effect.tryPromise(() => import("./companions.json")).pipe(
      Effect.match({
        onSuccess: (files) => Msg.FileLoaded({ name, content: files.default[index] }),
        onFailure: () =>
          Msg.FileLoaded({
            name,
            content: "Could not load this file. Open the full example on GitHub.",
          }),
      }),
    ),
);
export function exampleFiles(
  h: H,
  item: Example | undefined,
  files: Companion[],
  name: string,
  content: string,
) {
  const file = files.find((f) => f.name === name) ?? files[0];
  const automation = file.automation;
  const provider = automation?.triggers[0]?.provider;
  const related = triggerGroups(files).find((group) => group.files.includes(file));
  return h.dialog
    .modal(true)
    .class("library", "file-viewer")
    .attr("aria-label", "Example files")
    .on("cancel", Msg.CloseLibrary())
    .children(
      h.div
        .class("dialog-head")
        .children(
          provider
            ? providerMark(h, provider)
            : art(h, item ? (exampleArt[item.id] ?? "factory") : "flow"),
          h.strong(item ? displayName(item) : "Feature delivery"),
          h.span.class("grow"),
          close(h),
        ),
      h.div.class("file-select").children(
        h.select
          .attr("aria-label", "Companion file")
          .value(file.name)
          .on("change", ({ value }) => Msg.File({ name: value }))
          .children(files.map((f) => h.option.attr("value", f.name).children(f.name))),
      ),
      provider &&
        automation &&
        h.div
          .class("trigger-info")
          .children(
            h.strong(brand(provider).name),
            icon(h, "ArrowRight"),
            automation.stage
              ? "Stage · " + automation.stage
              : automation.worker
                ? "Worker · " + automation.worker
                : "Foreman",
            h.span.class("grow"),
            files === featureFiles ? "Demo automation" : "Example automation",
          ),
      related &&
        related.files.length > 1 &&
        h.div.class("related-triggers").children(
          related.files.map((f) =>
            h.button
              .attr("aria-pressed", String(file === f))
              .on("click", Msg.File({ name: f.name }))
              .children(f.name.split("/")[1]),
          ),
        ),
      h.pre(content),
      h.div
        .class("library-footer")
        .children(
          h.span("Read-only example · Export saves factory.yaml"),
          item && link(h, source + "/" + item.id, "Full example"),
        ),
    );
}
export function overview(h: H, item: Example) {
  const group = (heading: string, files: Example["files"], kind: "Bot" | "Zap" | "Server") =>
    files.length > 0 &&
    h.section.class("resource-group").children(
      h.small(heading),
      files.map((f) =>
        h.button
          .on("click", Msg.File({ name: f.name }))
          .children(
            f.automation?.triggers[0]
              ? providerMark(h, f.automation.triggers[0].provider)
              : art(
                  h,
                  kind === "Server"
                    ? "server"
                    : kind === "Zap"
                      ? "bolt"
                      : f.detail === "FOREMAN"
                        ? "bot"
                        : "terminal",
                ),
            h.strong(f.name.split("/")[1].replace(/\.yaml$/, "")),
            h.div.class("grow"),
            h.span(f.detail.toLowerCase().replaceAll("_", " ")),
            icon(h, "ArrowRight"),
          ),
      ),
    );
  return h.div.class("overview").children(
    h.div.class("overview-body").children(
      h.div.class("dynamic-label").children(icon(h, "Zap"), "Dynamic routing"),
      h.h2(art(h, exampleArt[item.id] ?? "factory"), displayName(item)),
      h.p(item.description),
      group("Automations", automations(item), "Zap"),
      group("Workers", workers(item), "Bot"),
      group(
        "Runners",
        item.files.filter((f) => f.name.startsWith("runners/")),
        "Server",
      ),
      h.p("Workers decide how to proceed. Add a stage to define a playable blueprint."),
      h.div.class("overview-links").children(
        h.button
          .class("secondary")
          .on("click", Msg.File({ name: item.files[0].name }))
          .children(icon(h, "Folder"), "Browse files"),
        link(h, source + "/" + item.id, "Full example"),
      ),
    ),
  );
}
