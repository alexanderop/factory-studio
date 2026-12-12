import "@fontsource-variable/inter/index.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "./style.css";
import "./warp/library.css";
import { guide } from "./guide/view";
import { installArtwork, stageArt } from "./art";
import { art, icon, tool, type H } from "./view";
import {
  ReadCompanion,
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
import { Model, Msg, updated } from "./model";
import { advance, describe, start, type Run } from "./simulation";
import { Canvas, Editor } from "./mounts";
import { blank, feature, nested } from "./examples";
import { installIcons, type Icon } from "./icons";
import { scopeAt, title, validate, type Factory } from "./factory";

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
  const wait = s.gate || s.choices.length > 0;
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
                art(h, stageArt(run.node, stage?.["x-studio-icon"], !!stage?.stages)),
              s.done
                ? "Completed"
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
  const warp = data?.schemaVersion === "v1alpha1";
  const example = warp ? findExample(data.name) : undefined;
  const dynamic = example && !data?.blueprint;
  const detail = data && run ? describe(data, run) : null;
  const blocked = !!detail?.gate || !!detail?.choices.length;
  const scope = scopeAt(data ?? { name: "", repositories: [] }, run?.path ?? m.scope);
  const count = Object.keys(
    scopeAt(validate(m.visible).data ?? { name: "", repositories: [] }, run?.path ?? m.scope)
      ?.stages ?? {},
  ).length;
  const playing = run && !run.paused && !detail?.done;
  const file = (label: string, text: string, ic: Icon) =>
    h.button.on("click", Msg.Replace({ text })).children(icon(h, ic), label);
  return h.main
    .class(m.mobileCanvas && "show-canvas", m.fullscreen && "fullscreen", !!run && "simulating")
    .children(
      h.header.children(
        h.div
          .class("brand")
          .children(h.img.attrs({ src: "./mark.svg", alt: "" }), "Factory Studio"),
        h.span.class("slash").children("/"),
        h.div.class("project").children(
          h.button
            .class("project-name")
            .attr("aria-expanded", String(m.menu))
            .on("click", Msg.Menu())
            .children(
              h.span(example ? displayName(example) : (data?.name ?? "Draft")),
              icon(h, "ChevronDown"),
            ),
          m.menu && h.div.class("backdrop").on("click", Msg.Menu()),
          m.menu &&
            h.div
              .class("dropdown")
              .children(
                file("New factory", blank, "FilePlus2"),
                h.button
                  .on("click", Msg.Examples())
                  .children(icon(h, "Library"), "Browse Warp examples"),
                h.small("Studio starters"),
                file("Feature delivery", feature, "GitBranch"),
                file("Release checks", nested, "Layers"),
              ),
        ),
        h.div.class("grow"),
        h.button
          .class("examples-button")
          .attr("aria-label", "Examples")
          .on("click", Msg.Examples())
          .children(icon(h, "Library"), h.span("Examples")),
        h.button
          .class("spec-link")
          .attrs({ "aria-label": "Spec", title: "Open Factory Spec guide" })
          .on("click", Msg.Guide({ page: 0 }))
          .children(icon(h, "BookOpen"), h.span("Spec")),
        h.span.class("divider"),
        h.button
          .class("mobile-toggle")
          .on("click", Msg.TogglePanel())
          .children(
            icon(h, m.mobileCanvas ? "FileCode2" : "Workflow"),
            m.mobileCanvas ? "YAML" : "Blueprint",
          ),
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
      h.div.class("workspace").children(
        h.section.class("source").children(
          h.div.class("bar").children(
            icon(h, "FileCode2"),
            h.strong("factory.yaml"),
            h.div.class("grow"),
            example &&
              h.button
                .class("files-button")
                .on("click", Msg.File({ name: example.files[0].name }))
                .children(icon(h, "Folder"), "Files"),
            m.copied && h.small(m.copied),
            tool(h, "Wand", "Autocomplete (Ctrl+Space)", Msg.Complete()),
            tool(h, m.copied === "Copied" ? "Check" : "Copy", "Copy YAML", Msg.Copy()),
            tool(h, "PanelLeft", "Hide editor", Msg.Fullscreen()),
          ),
          h.div
            .class("editor")
            .onMount(
              Editor({
                text: m.text,
                line: m.line,
                revision: m.revision,
                completeRequest: m.completeRequest,
              }),
            ),
          data && run && simulation(h, data, run, m),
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
                h.span
                  .class("spec-version")
                  .children(warp ? "Warp v1alpha1 · compatibility" : "Open Factory Spec v0.1"),
                icon(h, m.errors ? "ChevronDown" : "ChevronUp"),
              ),
            m.errors &&
              h.div
                .class("issues")
                .children(
                  issues.length
                    ? issues.map((i) =>
                        h.button
                          .on("click", Msg.Line({ line: i.line }))
                          .children(h.b("L" + i.line), i.message),
                      )
                    : h.p(
                        warp
                          ? "Warp example compatibility checks passed. This checks shared factory and blueprint rules plus the Warp fields used here. It does not validate the full Warp runtime configuration."
                          : "Factory schema and blueprint checks passed. External worker, runner and prompt files are outside this single-file check.",
                      ),
                ),
          ),
        ),
        h.section.class("graph").children(
          h.div.class("bar").children(
            m.fullscreen && tool(h, "PanelLeft", "Show editor", Msg.Fullscreen()),
            icon(h, "Workflow"),
            h.strong(dynamic ? "Factory overview" : "Blueprint"),
            !dynamic && h.span.class("count").children(count + " stage" + (count === 1 ? "" : "s")),
            h.div.class("grow"),
            tool(h, "Undo2", "Undo", Msg.Undo(), !m.past.length),
            tool(h, "Redo2", "Redo", Msg.Redo(), !m.future.length),
            h.span.class("divider"),
            h.button
              .class("secondary", "add-stage")
              .disabled(!data || !!run)
              .on("click", Msg.AddStage())
              .children(icon(h, "Plus"), "Add stage"),
            !run &&
              tool(
                h,
                m.fullscreen ? "Minimize" : "Maximize",
                "Toggle full canvas",
                Msg.Fullscreen(),
              ),
          ),
          h.div.class("canvas", dynamic && "concealed").onMount(Canvas(m)),
          dynamic && overview(h, example),
          !data && h.span.class("warning").children("Fix YAML to update the canvas"),
        ),
      ),
      m.gallery && gallery(h, m),
      m.guide && guide(h, m.guide, m.copied),
      example && m.file && exampleFiles(h, example, m.file, m.fileBody),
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
  props: Schema.Struct({ initial: Schema.String }),
  model: Model,
  message: Msg,
}).make({
  init: ({ props: { initial } }) => ({
    text: initial,
    visible: validate(initial).data ? initial : feature,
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
    mobileCanvas: true,
    fullscreen: false,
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
        gallery: false,
        file: "",
        fullscreen: false,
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
      const file = findExample(validate($.model.text).data?.name ?? "")?.files.find(
        (f) => f.name === name,
      );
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
    TogglePanel: ($) => $.evolve({ mobileCanvas: !$.model.mobileCanvas }),
    Fullscreen: ($) => $.evolve({ fullscreen: !$.model.fullscreen }),
    Complete: ($) => $.evolve({ completeRequest: $.model.completeRequest + 1 }),
    AddStage: ($) => $.evolve({ addRequest: $.model.addRequest + 1 }),
    Line: ($, { line }) => $.evolve({ line, revision: $.model.revision + 1 }),
    OpenScope: ($, { scope }) => $.evolve({ scope, line: 0 }),
    Play: ($) => {
      const m = $.model,
        r = m.run;
      return $.evolve({
        ...withRun(
          m,
          !r || (!r.path.length && r.node === "end") ? start() : { ...r, paused: !r.paused },
        ),
        fullscreen: false,
        mobileCanvas: true,
      });
    },
    Step: ($) => $.evolve(move($.model)),
    Answer: ($, { answer }) => $.evolve(move($.model, answer)),
    Stop: ($) => $.evolve(withRun($.model, null)),
    Speed: ($) => $.evolve({ speed: $.model.speed === 1 ? 2 : $.model.speed === 2 ? 0.5 : 1 }),
    Copy: ($) => $.run(Copy.make({ text: $.model.text })),
    Copied: ($, { label }) => $.evolve({ copied: label }),
    Download: ($) => $.run(Download.make({ text: $.model.text })),
  },
  subscriptions: ({ model: m }) => {
    const data = validate(m.text).data;
    const d = data && m.run && describe(data, m.run);
    return [
      d &&
        !d.done &&
        !d.choices.length &&
        !d.gate &&
        !m.guide &&
        !m.gallery &&
        !m.file &&
        !m.run?.paused &&
        Subscription.make("tick", m.revision + "-" + m.speed, () =>
          Stream.fromEffect(Effect.as(Effect.sleep(2100 / m.speed), Msg.Step())),
        ),
      !!m.copied &&
        Subscription.make("clear", m.copied, () =>
          Stream.fromEffect(Effect.as(Effect.sleep(1800), Msg.Copied({ label: "" }))),
        ),
      !m.guide &&
        HtmlSubscription.shortcuts([
          {
            key: "Escape",
            message: m.menu
              ? Msg.Menu()
              : m.run
                ? Msg.Stop()
                : m.fullscreen
                  ? Msg.Fullscreen()
                  : Msg.OpenScope({ scope: m.scope.slice(0, -1) }),
          },
        ]),
    ];
  },
  view,
});
const root = document.getElementById("app");
if (root) {
  installIcons();
  installArtwork();
  const initial = Effect.runSync(drafts().pipe(Effect.orElseSucceed(() => feature)));
  Layer.launch(BrowserHost.mount(Studio, { initial }, root)).pipe(Effect.runFork);
}
