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
export function station(name: string) {
  const key = /triage|intake|issue/i.test(name)
    ? "triage"
    : /plan|spec|design/i.test(name)
      ? "plan"
      : /implement|build|code|develop/i.test(name)
        ? "implement"
        : /review|test|verif|check|audit/i.test(name)
          ? "review"
          : /ship|deploy|release|publish/i.test(name)
            ? "ship"
            : "other";
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.classList.add("art", key);
  const use = document.createElementNS(icon.namespaceURI, "use");
  use.setAttribute("href", "./stations.svg#" + key);
  icon.append(use);
  return icon;
}
