import type { Factory } from "../factory";
import { Msg } from "../model";
import { art, icon, type H } from "../view";
import { demoReference, releaseDemo } from "./extensionDemo";
import "./extensionDemo.css";

export function extensionDemo(h: H, factory: Factory) {
  const demo = releaseDemo(factory);
  const change = (label: string, before: string, after: string) =>
    h.div
      .class("override-row")
      .children(
        h.strong(label),
        h.div.children(
          h.span(before),
          icon(h, "ArrowRight"),
          h.span.class("override-value").children(after === before ? "Unchanged" : after),
        ),
      );
  return h.div.class("overview-body", "shared-overview", "extension-demo").children(
    h.div.class("dynamic-label").children(icon(h, "Layers"), "Local demo · extends"),
    h.h2("Extend release notes"),
    h.p.children(
      "Studio uses a bundled blueprint for ",
      h.code(demoReference),
      ". No Warp connection is needed.",
    ),
    demo
      ? h.div.children(
          h.div
            .class("inherited-route")
            .children(
              art(h, "write"),
              "Draft",
              icon(h, "ArrowRight"),
              art(h, "shield"),
              "Review",
              icon(h, "ArrowRight"),
              "End",
            ),
          h.p("The shared workflow sends revisions back to Draft. Your factory keeps both routes."),
          h.details.children(h.summary("View shared blueprint"), h.pre(demo.baseYaml)),
          h.div
            .class("override-grid")
            .children(
              h.div
                .class("override-columns")
                .children(h.strong("Shared blueprint"), h.strong("Your factory")),
              change("Review worker", demo.originalWorker, demo.worker),
              change("Signoff question", demo.originalQuestion, demo.question),
            ),
          h.p(
            "Edit the reviewer or question in YAML to update the comparison. Open a copy to play the result. Undo restores the import.",
          ),
          h.button
            .class("primary")
            .on("click", Msg.Replace({ text: demo.text }))
            .children("Open playable copy", icon(h, "ArrowRight")),
        )
      : h.p(
          "This demo can apply only staffing.review and gateOverrides.review.signoff.prompt. Remove other overrides to preview the result. The original import is still available for export.",
        ),
  );
}
