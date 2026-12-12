import { svg, type Icon } from "./icons";
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = "") => {
  const node = document.createElement(tag);
  node.className = cls;
  if (text) node.textContent = text;
  return node;
};
export function button(label: string, icon: Icon | null, click: () => void, cls = "tool") {
  const b = el("button", cls);
  b.type = "button";
  b.title = label;
  b.setAttribute("aria-label", label);
  if (icon) b.append(svg(icon));
  if (!icon || cls !== "tool") b.append(label);
  b.onclick = click;
  return b;
}
