import { agentPrompt } from "./agentPrompt";
import { Msg, type Model } from "./model";
import { specSource } from "./spec/source";
import { icon, tool, type H } from "./view";
import "./agentPrompt.css";

export function agentPromptDialog(h: H, m: Model) {
  const state = m.agent;
  if (!state) return;
  const copied = m.copied === "Copied";
  const failed = m.copied === "Copy failed";
  return h.dialog
    .modal(true)
    .class("agent-dialog")
    .attr("aria-label", "Agent prompt")
    .on("cancel", Msg.CloseAgent())
    .children(
      h.div
        .class("dialog-head")
        .children(
          icon(h, "Agent"),
          h.strong("Design with your agent"),
          h.span.class("grow"),
          tool(h, "X", "Close agent prompt", Msg.CloseAgent()),
        ),
      h.div.class("fields").children(
        h.p(
          "Paste the prompt into Claude Code, Codex or another local agent. Answer its questions, then open the Studio link it generates or paste the YAML here.",
        ),
        h.label.children(
          h.span.children(
            "What should your factory do? ",
            h.span.class("optional").children("Optional"),
          ),
          h.textarea
            .attrs({
              "aria-label": "Factory idea",
              placeholder:
                "Turn a GitHub issue into a tested pull request. Ask me to approve any database changes.",
              rows: "3",
            })
            .value(state.idea)
            .on("input", ({ value }) => Msg.AgentIdea({ idea: value })),
        ),
        h.div
          .class("agent-includes")
          .children(
            icon(h, "BookOpen"),
            h.span.children(
              "Includes the full ",
              h.a
                .attrs({ href: specSource, target: "_blank", rel: "noreferrer" })
                .children("Open Factory Spec 0.2.0", icon(h, "ArrowUpRight")),
              ", guidance on hooks and shared components, and a YAML example. The prompt leaves out your current file.",
            ),
          ),
        state.preview &&
          h.textarea
            .class("prompt-preview")
            .attrs({ "aria-label": "Full agent prompt", readonly: "", spellcheck: "false" })
            .value(agentPrompt(state.idea)),
        h.div
          .class("agent-status")
          .attr("role", "status")
          .children(
            failed
              ? "Select the prompt above and copy it manually."
              : copied
                ? "Copied. Paste into your agent to start."
                : "",
          ),
      ),
      h.div.class("dialog-foot").children(
        h.button
          .class("preview-toggle")
          .attr("aria-expanded", String(state.preview))
          .on("click", Msg.TogglePrompt())
          .children(
            icon(h, state.preview ? "ChevronUp" : "ChevronDown"),
            state.preview ? "Hide prompt" : "Preview prompt",
          ),
        h.button
          .class("primary")
          .on("click", Msg.CopyPrompt())
          .children(icon(h, copied ? "Check" : "Copy"), copied ? "Copied" : "Copy prompt"),
      ),
    );
}
