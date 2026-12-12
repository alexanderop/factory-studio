import { el } from "../dom";
import { svg } from "../icons";
import { artKeys, artName, illustration, isArt, stageArt, type Art } from "./index";

export function iconPicker(
  name: string,
  input: HTMLInputElement | HTMLTextAreaElement,
  original: unknown,
  nested: boolean,
) {
  const root = el("div", "picker");
  const trigger = el("button", "icon-preview");
  trigger.type = "button";
  trigger.title = "Choose stage icon";
  trigger.setAttribute("aria-label", trigger.title);
  const palette = el("div", "palette");
  palette.hidden = true;
  palette.setAttribute("role", "group");
  palette.setAttribute("aria-label", "Stage icons");
  let selected = isArt(original) ? original : undefined;
  function refresh() {
    trigger.setAttribute("aria-expanded", String(!palette.hidden));
    const key = selected ?? stageArt(name || input.value, undefined, nested);
    trigger.replaceChildren(illustration(key), svg("ChevronDown"));
    for (const option of palette.querySelectorAll("button")) {
      option.setAttribute("aria-pressed", String((option.dataset.key || undefined) === selected));
    }
  }
  function toggle() {
    if (!palette.childElementCount) {
      choice();
      for (const key of artKeys) choice(key);
    }
    palette.hidden = !palette.hidden;
    refresh();
    if (palette.hidden) trigger.focus();
    else focusChoice(palette.querySelector('button[aria-pressed="true"]'));
  }
  trigger.onclick = toggle;
  function choice(key?: Art) {
    const btn = el("button");
    btn.type = "button";
    btn.dataset.key = key ?? "";
    btn.title = key ? artName(key) : "Automatic";
    btn.setAttribute("aria-label", btn.title);
    btn.append(key ? illustration(key) : "Auto");
    btn.onclick = () => {
      selected = key;
      toggle();
    };
    palette.append(btn);
  }
  function focusChoice(target: HTMLButtonElement | null) {
    if (!target) return;
    for (const button of palette.querySelectorAll("button"))
      button.tabIndex = button === target ? 0 : -1;
    target.focus();
  }
  palette.addEventListener("keydown", (event) => {
    const options = Array.from(palette.querySelectorAll("button"));
    const index = options.findIndex((button) => button === event.target);
    const columns = getComputedStyle(palette).gridTemplateColumns.split(" ").length;
    const offsets: Record<string, number> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: columns,
      ArrowUp: -columns,
      Home: -index,
      End: options.length - index - 1,
    };
    if (!Object.hasOwn(offsets, event.key)) return;
    event.preventDefault();
    focusChoice(options[index + offsets[event.key]]);
  });
  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !palette.hidden) {
      event.preventDefault();
      toggle();
    }
  });
  if (!name) input.addEventListener("input", refresh);
  root.append(trigger, palette);
  refresh();
  return {
    root,
    value: () => selected,
    changed: () => selected !== (isArt(original) ? original : undefined),
  };
}
