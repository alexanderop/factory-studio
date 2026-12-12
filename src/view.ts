import type { Art } from "./art";
import type { Html } from "@effect/ui/html";
import type { Msg } from "./model";
import type { Icon } from "./icons";
export type H = Html.H<typeof Msg.Type>;
export const icon = (h: H, name: Icon) =>
  h.svg
    .class("icon", "i-" + name)
    .attrs({ viewBox: "0 0 24 24", "aria-hidden": "true" })
    .children(h.use.attr("href", "#" + name));
export const tool = (h: H, name: Icon, label: string, action: typeof Msg.Type, disabled = false) =>
  h.button
    .class("tool")
    .attrs({ title: label, "aria-label": label })
    .disabled(disabled)
    .on("click", action)
    .children(icon(h, name));

export const art = (h: H, key: Art) =>
  h.svg
    .class("art", "art-" + key)
    .attrs({ viewBox: "0 0 64 64", "aria-hidden": "true" })
    .children(h.use.attr("href", "#art-" + key));
