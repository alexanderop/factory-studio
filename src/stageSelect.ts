import { illustration, stageArt } from "./art";
import { el } from "./dom";
import type { Scope } from "./factory";
import { svg } from "./icons";

let nextId = 0;
type StageChoice = { stage: string; label: string; detail?: string; finish?: boolean };

export function stageSelect(label: string, scope: Scope, choices: StageChoice[], initial: number) {
  const menu = optionSelect(label, choices, initial, ({ stage }) => {
    const target = scope.stages[stage];
    return target
      ? illustration(stageArt(stage, target["x-studio-icon"], !!target.stages || !!target.extends))
      : svg("Flag");
  });
  return {
    wrap: menu.wrap,
    get value() {
      return choices[menu.selectedIndex].stage;
    },
    get selectedIndex() {
      return menu.selectedIndex;
    },
  };
}

export function optionSelect<T extends { label: string; detail?: string; finish?: boolean }>(
  label: string,
  choices: T[],
  initial: number,
  mark: (choice: T) => SVGElement,
  onChange?: (choice: T) => void,
) {
  const wrap = el("div", "stage-select");
  const caption = el("label", "", label);
  const control = el("button", "stage-select-control");
  const list = el("div", "stage-options");
  control.id = "stage-select-" + ++nextId;
  control.type = "button";
  caption.htmlFor = control.id;
  list.id = control.id + "-list";
  list.popover = "auto";
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", label);
  control.popoverTargetElement = list;
  control.setAttribute("role", "combobox");
  control.setAttribute("aria-controls", list.id);
  control.setAttribute("aria-expanded", "false");
  wrap.append(caption, control, list);

  function content(choice: T) {
    const { label, detail } = choice;
    const text = el("span", "option-name", label);
    if (detail) text.append(el("small", "", detail));
    return [mark(choice), text];
  }

  let selected = initial;
  let active = initial;
  const options = choices.map((choice, index) => {
    const option = el("div", "stage-option");
    option.setAttribute("role", "option");
    option.id = list.id + "-" + index;
    if (choice.finish) option.classList.add("finish");
    option.append(...content(choice), svg("Check"));
    option.onpointermove = (event) => {
      if (event.pointerType === "mouse" && active !== index) highlight(index, false);
    };
    option.onmousedown = (e) => e.preventDefault();
    option.onclick = () => commit(index);
    list.append(option);
    return option;
  });
  function render() {
    const choice = choices[selected];
    control.replaceChildren(...content(choice), svg("ChevronDown"));
    control.title = [choice.label, choice.detail].filter(Boolean).join(" · ");
    options.forEach((option, i) => option.setAttribute("aria-selected", String(i === selected)));
  }
  function commit(index: number) {
    selected = index;
    render();
    list.hidePopover();
    control.focus({ preventScroll: true });
    onChange?.(choices[selected]);
  }
  function highlight(index: number, scroll = true) {
    active = index;
    control.setAttribute("aria-activedescendant", options[index].id);
    options.forEach((option, i) => option.classList.toggle("highlighted", i === index));
    if (scroll) options[index].scrollIntoView({ block: "nearest" });
  }

  // The dialog body scrolls independently. Keep the menu in the top layer,
  // anchored to the field, and flip above it when there is more room there.
  function position() {
    const rect = control.getBoundingClientRect();
    const field = wrap.getBoundingClientRect();
    const bounds = control.closest(".fields")!.getBoundingClientRect();
    if (rect.bottom < bounds.top || rect.top > bounds.bottom) {
      list.hidePopover();
      return;
    }
    const below = bounds.bottom - rect.bottom;
    const above = rect.top - bounds.top;
    const rowHeight = window.matchMedia("(pointer: coarse)").matches ? 44 : 38;
    const desired = Math.min(340, choices.length * rowHeight + 22);
    // Keep Save and Cancel clear if the full list fits above the field.
    const flip =
      below < desired &&
      (above >= desired || (rect.top > window.innerHeight - rect.bottom && above > below));
    const space = flip ? rect.top : window.innerHeight - rect.bottom;
    const width = Math.min(window.innerWidth - 24, Math.max(field.width, 236));
    const left = field.left + width > bounds.right ? field.right - width : field.left;
    list.style.width = width + "px";
    list.style.left = Math.max(12, Math.min(left, window.innerWidth - width - 12)) + "px";
    list.style.maxHeight = Math.min(340, space - 18) + "px";
    list.style.top = flip ? "auto" : rect.bottom + 6 + "px";
    list.style.bottom = flip ? window.innerHeight - rect.top + 6 + "px" : "auto";
  }
  const dismiss = () => list.hidePopover();
  list.onbeforetoggle = (event) => {
    const open = event.newState === "open";
    control.setAttribute("aria-expanded", String(open));
    const fields = control.closest(".fields");
    if (open) {
      control.focus({ preventScroll: true });
      active = selected;
      position();
      fields?.addEventListener("scroll", position);
      window.addEventListener("resize", dismiss);
    } else {
      fields?.removeEventListener("scroll", position);
      window.removeEventListener("resize", dismiss);
      search = "";
      control.removeAttribute("aria-activedescendant");
    }
  };
  list.ontoggle = () => {
    if (list.matches(":popover-open")) highlight(active);
  };
  let search = "";
  let typedAt = 0;
  control.onkeydown = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const open = list.matches(":popover-open");
    const key = event.key;
    if (key === "Tab") {
      if (open) dismiss();
      return;
    }
    if (open && ["Enter", " ", "Escape"].includes(key)) {
      event.preventDefault();
      event.stopPropagation();
      if (key === "Escape") dismiss();
      else commit(active);
      return;
    }
    const last = choices.length - 1;
    let index = open ? active : selected;
    if (key === "Home") index = 0;
    else if (key === "End") index = last;
    else if (key === "ArrowDown") index = open ? Math.min(last, active + 1) : selected;
    else if (key === "ArrowUp") index = open ? Math.max(0, active - 1) : selected;
    else if (key.length === 1 && key !== " ") {
      search = (event.timeStamp - typedAt < 700 ? search : "") + key.toLowerCase();
      typedAt = event.timeStamp;
      index = choices.findIndex((item) => item.label.toLowerCase().startsWith(search));
      if (index < 0) return;
    } else return;
    event.preventDefault();
    if (!open) list.showPopover();
    highlight(index);
  };
  render();
  return {
    wrap,
    control,
    caption,
    get selectedIndex() {
      return selected;
    },
  };
}
