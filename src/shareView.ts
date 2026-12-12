import { Command } from "@effect/ui";
import { Effect, Schema } from "effect";
import { Msg, type Model } from "./model";
import { shareUrl } from "./share";
import { icon, tool, type H } from "./view";

export const PrepareLink = Command.make(
  "PrepareLink",
  { args: { text: Schema.String } },
  ({ text }) =>
    Effect.tryPromise({
      try: () => shareUrl(text, location.href),
      catch: (error) =>
        error instanceof RangeError
          ? "This factory is too large for a link. Use Export to share the YAML file."
          : "This browser couldn’t create a link. Use Export to share the YAML file.",
    }).pipe(
      Effect.match({
        onSuccess: (link) => Msg.ShareReady({ link, error: "" }),
        onFailure: (error) => Msg.ShareReady({ link: "", error }),
      }),
    ),
);

export function shareDialog(h: H, m: Model) {
  if (!m.share) return;
  const { link, error } = m.share;
  const copied = m.copied === "Copied";
  return h.dialog
    .modal(true)
    .class("share-dialog")
    .attr("aria-label", "Share factory")
    .on("cancel", Msg.CloseShare())
    .children(
      h.div
        .class("dialog-head")
        .children(
          icon(h, "Link"),
          h.strong("Share factory"),
          h.span.class("grow"),
          tool(h, "X", "Close", Msg.CloseShare()),
        ),
      h.div.class("fields").children(
        error
          ? h.p.attr("role", "alert").children(error)
          : [
              h.p(
                "Anyone with the link can open an editable snapshot of your YAML. Later edits won’t change the link.",
              ),
              h.div.class("link-row").children(
                h.input
                  .attrs({ "aria-label": "Factory link", readonly: "", spellcheck: "false" })
                  .value(link),
                h.button
                  .class("primary")
                  .on("click", Msg.CopyLink())
                  .children(icon(h, copied ? "Check" : "Copy"), copied ? "Copied" : "Copy link"),
              ),
              h.div
                .attr("role", "status")
                .children(
                  m.copied === "Copy failed"
                    ? "Select the link and copy it manually."
                    : copied
                      ? "Link copied to clipboard."
                      : link.length > 8000
                        ? "Some apps shorten long links. Export the YAML if the link gets cut off."
                        : "",
                ),
              h.div
                .class("share-warning")
                .children(
                  icon(h, "LockKeyhole"),
                  h.span(
                    "The link includes comments and any secret values. Remove sensitive information before sharing.",
                  ),
                ),
            ],
      ),
    );
}
