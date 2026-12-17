import { Msg, type Model } from "../model";
import { art, icon, tool, type H } from "../view";
import { tokensFor } from "../yaml/tokens";
import { currentExamples } from "../examples/current";
import { chapters, steps, releaseNotes, whatsNewPage } from "./chapters";
import { reference } from "./reference";
import { specSource, specChanges } from "../spec/source";
import "./guide.css";

const jump = (page: number) => Msg.Guide({ page });
function prose(h: H, text: string) {
  return h.p.children(text.split("`").map((part, i) => (i % 2 ? h.code(part) : part)));
}
function code(h: H, text: string, copied: string, excerpt?: string) {
  const from = excerpt ? text.indexOf(excerpt) : 0;
  const to = from + (excerpt ?? text).trimEnd().length;
  let cursor = from;
  const parts = [];
  for (const token of tokensFor(text)) {
    if (token.from < from || token.to > to) continue;
    parts.push(
      text.slice(cursor, token.from),
      h.span.class("yaml-" + token.kind).children(text.slice(token.from, token.to)),
    );
    cursor = token.to;
  }
  parts.push(text.slice(cursor, to));
  return h.div.class("doc-code").children(
    h.div.children(
      icon(h, "FileCode2"),
      excerpt ? "factory.yaml · excerpt" : "factory.yaml",
      h.span.class("grow"),
      h.button
        .attr("aria-label", "Copy full YAML")
        .on("click", Msg.CopySample({ text }))
        .children(icon(h, copied === "Copied" ? "Check" : "Copy"), copied || "Copy full YAML"),
    ),
    h.pre.class("editor").children(parts),
  );
}

function newFeatures(h: H) {
  return h.button
    .class("release-link")
    .on("click", jump(whatsNewPage))
    .children(
      icon(h, "Flag"),
      h.strong(chapters[whatsNewPage].title),
      h.span("Hooks and shared components"),
      icon(h, "ArrowRight"),
    );
}

function versionChange(h: H) {
  return h.div
    .class("version-change")
    .children(
      h.code('schemaVersion: "0.1"'),
      icon(h, "ArrowRight"),
      h.code('schemaVersion: "0.2.0"'),
    );
}

function tryExamples(h: H) {
  return h.div.class("topic", "release-examples").children(
    h.h3("Try the new features"),
    h.p(
      "Opening an example stops playback and replaces your draft. Undo restores the previous YAML.",
    ),
    currentExamples.map(({ name, description, text }) =>
      h.button
        .attr("aria-label", "Open " + name)
        .on("click", Msg.Replace({ text }))
        .children(h.span.children(h.strong(name), description), icon(h, "ArrowRight")),
    ),
    h.a
      .attrs({ href: specChanges, target: "_blank", rel: "noreferrer" })
      .children("Compare 0.1 and 0.2.0 on GitHub", icon(h, "ArrowUpRight")),
  );
}

function walkthrough(h: H, index: number, copied: string) {
  const step = steps[index];
  const advance = (step: number) => Msg.GuideStep({ step });
  return h.div.class("walkthrough").children(
    h.div.class("demo").children(
      h.div.class("demo-route").children(
        steps.map((s, i) =>
          h.div.class("demo-stop").children(
            i > 0 && icon(h, "ArrowRight"),
            h.button
              .attr("aria-pressed", String(index === i))
              .on("click", advance(i))
              .children(art(h, s.picture), s.label),
          ),
        ),
      ),
      h.div.class("demo-body").children(
        h.div.attr("aria-live", "polite").children(h.h3(step.title), prose(h, step.body)),
        h.div.class("demo-actions").children(
          h.span("Step " + (index + 1) + " of " + steps.length),
          h.span.class("grow"),
          index === 2 &&
            h.button.class("secondary").on("click", advance(1)).children("Request revision"),
          h.button
            .class("primary")
            .on("click", advance((index + 1) % steps.length))
            .children(
              step.action,
              icon(h, index === steps.length - 1 ? "RotateCcw" : "ArrowRight"),
            ),
        ),
      ),
    ),
    code(h, releaseNotes, copied, step.excerpt),
  );
}
function results(h: H, query: string) {
  const normalize = (s: string) => s.toLowerCase().replace(/[’']/g, "");
  const terms = normalize(query)
    .replace(/\bv(?=\d+\.)/g, "")
    .split(/\s+/);
  const match = (s: string) => {
    const text = normalize(s);
    return terms.every((t) => text.includes(t));
  };
  const hits = query
    ? chapters.flatMap((c, i) =>
        match([c.label, c.title, c.intro, ...(c.sections ?? []).flat()].join(" ")) ? [i] : [],
      )
    : [];
  const fields = reference.filter((f) =>
    match([f.path, f.description, f.detail, f.type, f.status].join(" ")),
  );
  return h.div.class("spec-results").children(
    query && h.h2("Search results"),
    hits.length > 0 &&
      h.div
        .class("chapter-hits")
        .children(
          hits.map((i) =>
            h.button
              .on("click", jump(i))
              .children(
                icon(h, chapters[i].icon),
                chapters[i].label,
                h.span.class("grow"),
                icon(h, "ArrowRight"),
              ),
          ),
        ),
    !hits.length &&
      !fields.length &&
      h.p("No matching topics or fields. Try “worker”, “gate” or “model”."),
    fields.length > 0 &&
      h.div.class("field-list").children(
        h.small(
          fields.length +
            (fields.length === 1 ? " field" : " fields") +
            " · Open Factory Spec v0.2.0",
        ),
        fields.map((f) =>
          h.section.children(
            h.div.children(
              h.code(f.path),
              h.span.class("help-status").attr("data-status", f.status).children(f.status),
            ),
            h.code.class("field-type").children(f.type),
            h.p(f.description),
            f.detail && h.div.class("help-detail").children(f.detail),
          ),
        ),
      ),
  );
}
export function guide(h: H, state: NonNullable<Model["guide"]>, copied: string) {
  const { page, step } = state;
  const query = state.search.trim();
  const chapter = chapters[page];
  const next = chapters[page + 1];
  return h.dialog
    .modal(true)
    .class("spec-guide")
    .attr("aria-label", "Open Factory Spec")
    .on("cancel", Msg.CloseGuide())
    .children(
      h.div.class("dialog-head").children(
        icon(h, "BookOpen"),
        h.strong("Open Factory Spec"),
        h.span.class("spec-tag").children("v0.2.0"),
        h.span.class("grow"),
        h.a
          .attrs({
            href: specSource,
            "aria-label": "Official spec",
            target: "_blank",
            rel: "noreferrer",
          })
          .children(h.span("Official spec"), icon(h, "ArrowUpRight")),
        tool(h, "X", "Close guide", Msg.CloseGuide()),
      ),
      h.div.class("guide-layout").children(
        h.div.class("guide-side").children(
          h.label.class("find").children(
            icon(h, "Search"),
            h.input
              .attrs({
                type: "search",
                "aria-label": "Search documentation",
                placeholder: "Search topics and fields",
              })
              .value(state.search)
              .on("input", ({ value }) => Msg.GuideSearch({ search: value })),
          ),
          h.select
            .attr("aria-label", "Guide section")
            .value(query ? "search" : String(page))
            .on("change", ({ value }) => jump(Number(value)))
            .children(
              !!query && h.option.attr("value", "search").children("Results"),
              chapters.map((chapter, i) =>
                h.option.attr("value", String(i)).children(chapter.label),
              ),
            ),
          h.nav.attr("aria-label", "Guide sections").children(
            chapters.map((c, i) =>
              h.div.children(
                c.group && h.small(c.group),
                h.button
                  .attr("aria-current", !query && page === i ? "page" : "false")
                  .on("click", jump(i))
                  .children(icon(h, c.icon), c.label),
              ),
            ),
          ),
        ),
        h.section
          .key(query ? "search-" + query : String(page))
          .class("guide-content")
          .attrs({ tabindex: "0", "aria-label": query ? "Search results" : chapter.label })
          .children(
            query
              ? results(h, query)
              : h.div.children(
                  h.h2(chapter.title),
                  prose(h, chapter.intro),
                  page === 0 && newFeatures(h),
                  page === 0 && walkthrough(h, step, copied),
                  chapter.sections?.map(([heading, text], i) =>
                    h.div
                      .class("topic")
                      .children(
                        h.h3(heading),
                        prose(h, text),
                        page === whatsNewPage && i === 0 && versionChange(h),
                      ),
                  ),
                  page === whatsNewPage && tryExamples(h),
                  chapter.sample && code(h, chapter.sample, copied),
                  !next && results(h, ""),
                  next &&
                    h.button
                      .class("doc-next")
                      .on("click", jump(page + 1))
                      .children("Next", h.strong(next.label), icon(h, "ArrowRight")),
                ),
          ),
      ),
    );
}
