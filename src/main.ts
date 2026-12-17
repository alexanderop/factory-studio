import "@fontsource-variable/inter/index.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "./style.css";
import "./warp/library.css";
import { agentPrompt } from "./agentPrompt";
import { agentPromptDialog } from "./agentPromptView";
import { extensionDemo } from "./examples/extensionDemoView";
import { demoReference } from "./examples/extensionDemo";
import { whatsNewPage } from "./guide/chapters";
import { filesFor } from "./warp/triggers";
import { guide } from "./guide/view";
import { installArtwork, stageArt } from "./art";
import { art, icon, tool, type H } from "./view";
import {
  ReadCompanion,
  sketchcast,
  gallery,
  exampleFiles,
  overview,
  findExample,
  displayName,
} from "./warp/library";
import { BrowserHost, Html, HtmlSubscription } from "@effect/ui/html";
import { Command, Subscription } from "@effect/ui";
import { Effect, Layer, Schema, Stream } from "effect";
import { draftKey } from "./editor";
import { isShare, readShare } from "./share";
import { PrepareLink, shareDialog } from "./shareView";
import { Model, Msg, updated } from "./model";
import { advance, describe, start, type Run } from "./simulation";
import { Canvas, Editor } from "./mounts";
import { blank, engineering, feature, nested } from "./examples";
import { installIcons, type Icon } from "./icons";
import { stringify } from "yaml";
import { factorySource, scopeAt, title, validate, type Factory } from "./factory";

const Copy = Command.make("Copy", { args: { text: Schema.String } }, ({ text }) =>
  Effect.tryPromise(() => navigator.clipboard.writeText(text)).pipe(
    Effect.match({
      onSuccess: () => Msg.Copied({ label: "Copied" }),
      onFailure: () => Msg.Copied({ label: "Copy failed" }),
    }),
  ),
);
const Download = Command.make("Download", { args: { text: Schema.String } }, ({ text }) =>
  Effect.sync(() => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "application/yaml" }));
    a.download = "factory.yaml";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return Msg.Copied({ label: "Downloaded" });
  }),
);
const drafts = Effect.fn("Draft.read")(function* () {
  const stored = yield* Effect.try(() => localStorage.getItem(draftKey));
  return yield* Schema.decodeUnknownEffect(Schema.String)(stored ?? feature);
});
function simulation(h: H, data: Factory, run: Run, m: Model) {
  const s = describe(data, run);
  const stage = scopeAt(data, run.path)?.stages[run.node];
  const wait = s.imported || s.gate || s.choices.length > 0;
  return h.section
    .class("simulation")
    .attr("aria-label", "Simulation")
    .children(
      h.div
        .class("sim-controls")
        .children(
          h.strong("Simulation"),
          h.span.class("grow"),
          h.button.on("click", Msg.Speed()).children(m.speed + "×"),
          tool(h, "StepForward", "Next step", Msg.Step(), !!wait || s.done),
          tool(h, "Square", "Stop simulation", Msg.Stop()),
        ),
      h.div
        .class("sim-body")
        .attr("aria-live", "polite")
        .children(
          h.div
            .class("eyebrow")
            .children(
              run.node !== "start" &&
                run.node !== "end" &&
                art(
                  h,
                  stageArt(run.node, stage?.["x-studio-icon"], !!stage?.stages || !!stage?.extends),
                ),
              s.done
                ? "Completed"
                : s.imported
                  ? "Shared blueprint"
                  : s.gate
                    ? "Human gate"
                    : s.choices.length
                      ? "Choose a transition"
                      : run.paused
                        ? "Paused"
                        : "Running",
              " · ",
              s.label,
            ),
          h.div.class("who").children(icon(h, "Bot"), s.worker, " · ", s.mode),
          s.description && s.description.length > 330
            ? h.details.children(h.summary("Stage instructions"), h.p(s.description))
            : h.p(s.description),
          s.imported &&
            h.button
              .class("primary")
              .on("click", Msg.Answer({ answer: "return" }))
              .children("Simulate return"),
          s.inputs && h.p("Inputs · " + s.inputs),
          s.outputs && h.p("Outputs · " + s.outputs),
          s.gate &&
            h.form
              .class("gate-form")
              .on("submit", ({ entries }) =>
                Msg.Answer({
                  answer: String(entries.find(([name]) => name === "reply")?.[1] ?? ""),
                }),
              )
              .children(
                h.strong(s.gate[1].prompt),
                h.p(s.gate[1].outputs),
                s.gate[1].when && h.p("When · " + s.gate[1].when),
                h.input.attrs({
                  name: "reply",
                  "aria-label": "Gate response",
                  placeholder: "Simulate a response",
                  required: "",
                }),
                h.button.class("primary").attr("type", "submit").children("Respond"),
                s.gate[1].when &&
                  h.button
                    .attr("type", "button")
                    .on("click", Msg.Answer({ answer: "Gate skipped" }))
                    .children("Condition not met"),
              ),
          s.choices.map((e) =>
            h.button
              .class("choice")
              .on("click", Msg.Answer({ answer: e.stage }))
              .children(e.when, icon(h, "ArrowRight"), title(e.stage)),
          ),
          s.done && h.button.class("secondary").on("click", Msg.Stop()).children("Back to editing"),
          run.history.length > 0 && h.div.class("trail").children(run.history.join(" → ")),
        ),
    );
}
function view(h: H, m: Model) {
  const { data, issues } = validate(m.text);
  const run = m.run;
  const version = data?.schemaVersion ?? factorySource(m.text).doc.get("schemaVersion");
  const versionLabel =
    version === "v1alpha1"
      ? "Warp v1alpha1 · compatibility"
      : version === "0.1" || version === "0.2.0"
        ? "Open Factory Spec v" + version
        : "Open Factory Spec";
  const warp = data?.schemaVersion === "v1alpha1";
  const visible = validate(m.visible).data;
  const blueprint = visible?.blueprint;
  const shared = blueprint && "extends" in blueprint ? blueprint : undefined;
  const example = warp ? findExample(data.name) : undefined;
  const files = filesFor(data);
  const project = data?.name === sketchcast.name ? sketchcast : example;
  const dynamic = example && !data?.blueprint;
  const detail = data && run ? describe(data, run) : null;
  const blocked = !!detail?.imported || !!detail?.gate || !!detail?.choices.length;
  const scope = scopeAt(data ?? { name: "", repositories: [] }, run?.path ?? m.scope);
  const count = Object.keys(
    scopeAt(visible ?? { name: "", repositories: [] }, run?.path ?? m.scope)?.stages ?? {},
  ).length;
  const playing = run && !run.paused && !detail?.done;
  const file = (label: string, text: string, ic: Icon) =>
    h.button.on("click", Msg.Replace({ text })).children(icon(h, ic), label);
  return h.main.class(m.showCode && "show-code", !!run && "simulating").children(
    h.header.children(
      h.div.class("brand").children(h.img.attrs({ src: "./mark.svg", alt: "" }), "Factory Studio"),
      h.span.class("slash").children("/"),
      h.div.class("project").children(
        h.button
          .class("project-name")
          .attr("aria-expanded", String(m.menu))
          .on("click", Msg.Menu())
          .children(
            h.span(project ? displayName(project) : (data?.name ?? "Draft")),
            icon(h, "ChevronDown"),
          ),
        m.menu && h.div.class("backdrop").on("click", Msg.Menu()),
        m.menu &&
          h.div
            .class("dropdown")
            .children(
              file("New factory", blank, "FilePlus2"),
              h.button.on("click", Msg.Examples()).children(icon(h, "Library"), "Browse examples"),
              h.small("Studio starters"),
              file("Feature delivery", feature, "GitBranch"),
              file("Engineering review", engineering, "Workflow"),
              file("Release checks", nested, "Layers"),
              file(displayName(sketchcast), sketchcast.text, "Workflow"),
            ),
      ),
      h.div.class("grow"),
      h.button
        .class("agent-button")
        .attrs({ "aria-label": "Agent prompt", title: "Create a factory with your local agent" })
        .on("click", Msg.OpenAgent())
        .children(icon(h, "Agent"), h.span("Agent prompt")),
      h.button
        .class("examples-button")
        .attr("aria-label", "Examples")
        .on("click", Msg.Examples())
        .children(icon(h, "Library"), h.span("Examples")),
      h.button
        .class("spec-link")
        .attrs({ "aria-label": "Spec", title: "Open Factory Spec guide · What’s new in 0.2.0" })
        .on("click", Msg.Guide({ page: 0 }))
        .children(icon(h, "BookOpen"), h.span("Spec")),
      h.span.class("divider"),
      h.button
        .class("secondary", "share-button")
        .attrs({ "aria-label": "Share factory", title: "Share factory" })
        .on("click", Msg.Share())
        .children(icon(h, "Link"), h.span("Share")),
      h.button
        .class("secondary", "export")
        .attr("aria-label", "Export YAML")
        .on("click", Msg.Download())
        .children(icon(h, "Download"), h.span("Export")),
      h.button
        .class("primary", "play")
        .disabled(!scope || blocked)
        .on("click", Msg.Play())
        .children(
          icon(h, detail?.done ? "RotateCcw" : playing && !blocked ? "Pause" : "Play"),
          h.span(
            blocked
              ? "Waiting"
              : detail?.done
                ? "Replay"
                : playing
                  ? "Pause"
                  : run
                    ? "Resume"
                    : "Play",
          ),
          !run && h.span.class("wide").children(" simulation"),
        ),
    ),
    (m.shared || m.brokenLink) &&
      h.div
        .class("share-banner", m.brokenLink && "broken")
        .attr("role", m.brokenLink ? "alert" : "status")
        .children(
          icon(h, m.brokenLink ? "CircleAlert" : "Link"),
          h.span(
            m.brokenLink
              ? "This link couldn’t be opened. Showing your local draft."
              : "Shared snapshot · Edits stay in this tab until reload.",
          ),
          h.a
            .attrs({ href: location.pathname, target: "_blank", rel: "noopener" })
            .children(m.brokenLink ? "Open Studio" : "My draft", icon(h, "ArrowUpRight")),
        ),
    h.div.class("bar").children(
      h.div
        .class("view-switch")
        .attrs({ role: "group", "aria-label": "Workspace view" })
        .children(
          h.button
            .attrs({
              "aria-label": "Blueprint",
              title: "Show diagram",
              "aria-pressed": String(!m.showCode),
              "aria-controls": "diagram-view",
            })
            .on("click", Msg.View({ code: false }))
            .children(icon(h, "Pointer")),
          h.button
            .attrs({
              "aria-label": "YAML",
              title: "Edit YAML code",
              "aria-pressed": String(m.showCode),
              "aria-controls": "code-view",
            })
            .on("click", Msg.View({ code: true }))
            .children(icon(h, "Code")),
        ),
      h.strong(m.showCode ? "factory.yaml" : dynamic ? "Factory overview" : "Blueprint"),
      !m.showCode &&
        !dynamic &&
        !shared &&
        h.span.class("count").children(count + " stage" + (count === 1 ? "" : "s")),
      h.div.class("grow", "file-actions").children(
        files.length > 0 &&
          h.button
            .class("files-button")
            .attr("title", "Example files")
            .on("click", Msg.File({ name: files[0].name }))
            .children(icon(h, "Folder"), "Files"),
        !m.agent && m.copied && h.small(m.copied),
      ),
      tool(h, "Undo2", "Undo", Msg.Undo(), !m.past.length),
      tool(h, "Redo2", "Redo", Msg.Redo(), !m.future.length),
      h.span.class("divider"),
      m.showCode && tool(h, "Wand", "Autocomplete (Ctrl+Space)", Msg.Complete()),
      m.showCode
        ? tool(h, m.copied === "Copied" ? "Check" : "Copy", "Copy YAML", Msg.Copy())
        : h.button
            .class("secondary", "add-stage")
            .disabled(!data || !!run || !!shared)
            .on("click", Msg.AddStage())
            .children(icon(h, "Plus"), "Add stage"),
    ),
    h.div.class("workspace").children(
      h.div.class("views").children(
        h.section
          .class("source")
          .attr("id", "code-view")
          .children(
            h.div.class("editor").onMount(
              Editor({
                text: m.text,
                shared: m.shared,
                line: m.line,
                revision: m.revision,
                completeRequest: m.completeRequest,
              }),
            ),
          ),
        h.section
          .class("graph")
          .attr("id", "diagram-view")
          .children(
            h.div.class("canvas", (dynamic || !!shared) && "concealed").onMount(Canvas(m)),
            shared &&
              h.div.class("overview").children(
                shared.extends === demoReference && data
                  ? extensionDemo(h, data)
                  : h.div.class("overview-body", "shared-overview").children(
                      h.div.class("dynamic-label").children(icon(h, "Layers"), "Shared blueprint"),
                      h.h2(shared.extends),
                      h.p(
                        "This import supplies the entire workflow. Edit the settings below in YAML. Studio checks their structure. Only a runtime with access can load the stages, so Play and Add stage are unavailable.",
                      ),
                      (["params", "staffing", "workers", "gateOverrides"] as const).map(
                        (key) =>
                          shared[key] &&
                          h.section.children(
                            h.strong(key),
                            h.pre(stringify(shared[key]).trimEnd()),
                          ),
                      ),
                    ),
              ),
            dynamic && overview(h, example),

            !data &&
              h.button
                .class("warning")
                .on("click", Msg.View({ code: true }))
                .children("Fix YAML to update the canvas", icon(h, "ArrowRight")),
          ),
      ),
      data && run && simulation(h, data, run, m),
    ),
    h.div.class("validation", !!issues.length && "invalid").children(
      h.button
        .on("click", Msg.Errors())
        .attr("aria-expanded", String(m.errors))
        .children(
          icon(h, issues.length ? "CircleAlert" : "CircleCheck"),
          issues.length
            ? issues.length + " issue" + (issues.length === 1 ? "" : "s")
            : "Valid YAML",
          h.span.class("grow"),
          h.span.class("spec-version").children(versionLabel),
          icon(h, m.errors ? "ChevronDown" : "ChevronUp"),
        ),
      m.errors &&
        h.div.class("issues").children(
          issues.length
            ? issues.map((i) =>
                h.button
                  .on("click", Msg.Line({ line: i.line, reveal: true }))
                  .children(h.b("L" + i.line), i.message),
              )
            : h.p(
                warp
                  ? "Warp example compatibility checks passed. This checks shared factory and blueprint rules plus the Warp fields used here. It does not validate the full Warp runtime configuration."
                  : version === "0.2.0"
                    ? "Manifest and local routes checked. Studio does not load external files, resolve shared components or execute hooks."
                    : 'Studio checked this file against the original 0.1 schema and local routing rules. To use hooks or shared imports, set schemaVersion to "0.2.0".',
              ),
          (version === "0.1" || version === "0.2.0") &&
            h.button
              .class("changes-link")
              .on("click", Msg.Guide({ page: whatsNewPage }))
              .children(icon(h, "BookOpen"), "What’s new in 0.2.0", icon(h, "ArrowRight")),
        ),
    ),
    m.agent && agentPromptDialog(h, m),
    m.share && shareDialog(h, m),
    m.gallery && gallery(h, m),
    m.guide && guide(h, m.guide, m.copied),
    files.length > 0 && m.file && exampleFiles(h, example, files, m.file, m.fileBody),
  );
}
function withRun(m: Model, run: Run | null) {
  return {
    run,
    revision: m.revision + 1,
    line: run ? (validate(m.text).lines.get(run.node) ?? 0) : 0,
  };
}
function move(m: Model, answer?: string) {
  const data = validate(m.text).data;
  if (!data || !m.run) return m;
  return withRun(m, advance(data, m.run, answer));
}
const Studio = Html.component({
  name: "Studio",
  props: Schema.Struct({
    initial: Schema.String,
    shared: Schema.Boolean,
    brokenLink: Schema.Boolean,
  }),
  model: Model,
  message: Msg,
}).make({
  init: ({ props: { initial, shared, brokenLink } }) => ({
    shared,
    brokenLink,
    share: null,
    agent: null,
    text: initial,
    visible: shared || validate(initial).data ? initial : feature,
    past: [],
    future: [],
    run: null,
    speed: 1,
    scope: [],
    menu: false,
    gallery: false,
    guide: null,
    file: "",
    fileBody: "",
    query: "",
    filter: "All",
    errors: !validate(initial).data,
    addRequest: 0,
    completeRequest: 0,
    line: 0,
    revision: 0,
    showCode: !validate(initial).data,
    copied: "",
  }),
  update: {
    Edit: ($, { text }) =>
      $.evolve({
        ...updated($.model, text),
        past: [...$.model.past.slice(-99), $.model.text],
        future: [],
      }),
    Replace: ($, { text }) =>
      $.evolve({
        ...updated($.model, text),
        scope: [],
        guide: null,
        gallery: false,
        file: "",
        showCode: false,
        past: [...$.model.past.slice(-99), $.model.text],
        future: [],
      }),
    Undo: ($) => {
      const m = $.model,
        text = m.past.at(-1);
      return text === undefined
        ? m
        : $.evolve({
            ...updated(m, text),
            past: m.past.slice(0, -1),
            future: [m.text, ...m.future],
          });
    },
    Redo: ($) => {
      const m = $.model,
        text = m.future[0];
      return text === undefined
        ? m
        : $.evolve({ ...updated(m, text), past: [...m.past, m.text], future: m.future.slice(1) });
    },
    Guide: ($, { page }) =>
      $.evolve({ guide: { page, step: 0, search: "" }, menu: false, copied: "" }),
    GuideStep: ($, { step }) =>
      $.model.guide ? $.evolve({ guide: { ...$.model.guide, step } }) : $.model,
    GuideSearch: ($, { search }) =>
      $.model.guide ? $.evolve({ guide: { ...$.model.guide, search } }) : $.model,
    CopySample: ($, { text }) => $.run(Copy.make({ text })),
    CloseGuide: ($) => $.evolve({ guide: null, copied: "" }),
    Examples: ($) => $.evolve({ gallery: true, menu: false, query: "", filter: "All" }),
    CloseLibrary: ($) => $.evolve({ gallery: false, file: "" }),
    File: ($, { name }) => {
      const file = filesFor(validate($.model.text).data).find((f) => f.name === name);
      if (file && "content" in file) return $.evolve({ file: name, fileBody: file.content });
      return file
        ? $.evolve({ file: name, fileBody: "Loading…" }).run(
            ReadCompanion.make({ name, index: file.index }),
          )
        : $.model;
    },
    FileLoaded: ($, { name, content }) =>
      name === $.model.file ? $.evolve({ fileBody: content }) : $.model,
    Search: ($, { query }) => $.evolve({ query }),
    Filter: ($, { filter }) => $.evolve({ filter }),
    Menu: ($) => $.evolve({ menu: !$.model.menu }),
    Errors: ($) => $.evolve({ errors: !$.model.errors }),
    View: ($, { code }) => $.evolve({ showCode: code }),
    Complete: ($) => $.evolve({ completeRequest: $.model.completeRequest + 1 }),
    AddStage: ($) => $.evolve({ addRequest: $.model.addRequest + 1 }),
    Line: ($, { line, reveal }) =>
      $.evolve({ line, showCode: reveal || $.model.showCode, revision: $.model.revision + 1 }),
    OpenScope: ($, { scope }) => $.evolve({ scope, line: 0 }),
    Play: ($) => {
      const m = $.model,
        r = m.run;
      return $.evolve({
        ...withRun(
          m,
          !r || (!r.path.length && r.node === "end") ? start() : { ...r, paused: !r.paused },
        ),
        showCode: r ? m.showCode : false,
      });
    },
    Step: ($) => $.evolve(move($.model)),
    Answer: ($, { answer }) => $.evolve(move($.model, answer)),
    Stop: ($) => $.evolve(withRun($.model, null)),
    Speed: ($) => $.evolve({ speed: $.model.speed === 1 ? 2 : $.model.speed === 2 ? 0.5 : 1 }),
    OpenAgent: ($) => $.evolve({ agent: { idea: "", preview: false }, menu: false, copied: "" }),
    AgentIdea: ($, { idea }) =>
      $.model.agent ? $.evolve({ agent: { ...$.model.agent, idea }, copied: "" }) : $.model,
    TogglePrompt: ($) =>
      $.model.agent
        ? $.evolve({ copied: "", agent: { ...$.model.agent, preview: !$.model.agent.preview } })
        : $.model,
    CopyPrompt: ($) =>
      $.model.agent ? $.run(Copy.make({ text: agentPrompt($.model.agent.idea) })) : $.model,
    CloseAgent: ($) => $.evolve({ agent: null, copied: "" }),
    Share: ($) =>
      $.evolve({ copied: "", menu: false }).run(PrepareLink.make({ text: $.model.text })),
    ShareReady: ($, { link, error }) => $.evolve({ share: { link, error } }),
    CloseShare: ($) => $.evolve({ share: null, copied: "" }),
    CopyLink: ($) =>
      $.model.share?.link ? $.run(Copy.make({ text: $.model.share.link })) : $.model,
    Copy: ($) => $.run(Copy.make({ text: $.model.text })),
    Copied: ($, { label }) =>
      $.evolve({
        copied: label,
        ...($.model.agent && label === "Copy failed"
          ? { agent: { ...$.model.agent, preview: true } }
          : {}),
      }),
    Download: ($) => $.run(Download.make({ text: $.model.text })),
  },
  subscriptions: ({ model: m }) => {
    const data = validate(m.text).data;
    const d = data && m.run && describe(data, m.run);
    return [
      d &&
        !d.done &&
        !d.choices.length &&
        !d.imported &&
        !d.gate &&
        !m.agent &&
        !m.share &&
        !m.guide &&
        !m.gallery &&
        !m.file &&
        !m.run?.paused &&
        Subscription.make("tick", m.revision + "-" + m.speed, () =>
          Stream.fromEffect(Effect.as(Effect.sleep(2100 / m.speed), Msg.Step())),
        ),
      !!m.copied &&
        !(m.agent && m.copied === "Copy failed") &&
        Subscription.make("clear", m.copied, () =>
          Stream.fromEffect(Effect.as(Effect.sleep(1800), Msg.Copied({ label: "" }))),
        ),
      !m.guide &&
        HtmlSubscription.shortcuts([
          {
            key: "Escape",
            message: m.agent
              ? Msg.CloseAgent()
              : m.share
                ? Msg.CloseShare()
                : m.menu
                  ? Msg.Menu()
                  : m.run
                    ? Msg.Stop()
                    : Msg.OpenScope({ scope: m.showCode ? m.scope : m.scope.slice(0, -1) }),
          },
        ]),
    ];
  },
  view,
});
const startup = Effect.fn("Studio.open")(function* (hash: string) {
  const local = drafts().pipe(Effect.orElseSucceed(() => feature));
  if (isShare(hash)) {
    const snapshot = yield* Effect.tryPromise(() => readShare(hash)).pipe(
      Effect.orElseSucceed(() => null),
    );
    if (snapshot !== null) return { initial: snapshot, shared: true, brokenLink: false };
    return { initial: yield* local, shared: false, brokenLink: true };
  }
  return { initial: yield* local, shared: false, brokenLink: false };
});
const root = document.getElementById("app");
if (root) {
  installIcons();
  installArtwork();
  // Pasting another snapshot URL into the current tab only changes the fragment.
  window.addEventListener("hashchange", (event) => {
    if (isShare(location.hash) || isShare(new URL(event.oldURL).hash)) location.reload();
  });
  startup(location.hash).pipe(
    Effect.flatMap((props) => Layer.launch(BrowserHost.mount(Studio, props, root))),
    Effect.runFork,
  );
}
