import { illustration } from "./art";
import { arrow, connector } from "./connections";
import { button, el } from "./dom";
import { title } from "./factory";
import { Msg, type Send } from "./model";
import type { Box } from "./parallel";
import { brand, type TriggerGroup } from "./warp/triggers";
import "./triggers.css";

export const triggerHeight = 86;
export const triggerPitch = 186;

function triggerLogo(provider: string) {
  const { name, src } = brand(provider);
  if (!src) return illustration("bolt");
  const img = el("img", "provider-logo provider-" + provider);
  img.src = src;
  img.alt = name;
  return img;
}

export function triggerButton(group: TriggerGroup, card: HTMLElement, open: Send) {
  const { stage, provider, events, files } = group;
  const root = stage === "start";
  const name = brand(provider).name;
  const summary = events.length === 1 ? events[0] : events.length + " events";
  const hint = name + " · " + events.join(", ") + " → " + title(stage);
  const wrap = el("div", "trigger-entry");
  const control = button(name + " triggers for " + title(stage), null, () =>
    open(Msg.File({ name: files[0].name })),
  );
  control.className = root ? "trigger-card" : "stage-trigger";

  control.removeAttribute("title");
  control.dataset.hint = hint;
  control.setAttribute("aria-description", events.join(", ") + ". Open automation files.");
  control.replaceChildren(triggerLogo(provider));
  const mark = (on: boolean) => card.classList.toggle("trigger-target", on);
  control.onpointerenter = control.onfocus = () => mark(true);
  control.onpointerleave = control.onblur = () => mark(false);
  wrap.append(control);
  if (root) {
    const label = el("span", "trigger-label");
    label.append(el("strong", "", name), el("span", "", summary));
    control.append(label);
  }
  return { control, wrap };
}

// The root row feeds the foreman. A stage target is pinned to that card,
// including when its parent workflow has been opened in a separate scope.
export function drawTriggers(
  layer: HTMLElement,
  groups: TriggerGroup[],
  boxes: Map<string, Box>,
  cards: Map<string, HTMLElement>,
  open: Send,
  disabled: boolean,
) {
  layer.replaceChildren();
  const starts = groups.filter((g) => g.stage === "start");
  for (const group of groups) {
    const { stage } = group;
    const target = boxes.get(stage);
    const card = cards.get(stage);
    if (!target || !card) continue;
    const root = stage === "start";
    const { wrap, control } = triggerButton(group, card, open);
    control.disabled = disabled;
    if (root) {
      const index = starts.indexOf(group) - (starts.length - 1) / 2;
      const source = {
        x: target.x + index * triggerPitch,
        y: target.y - target.h / 2 - triggerHeight + 25,
        w: triggerPitch - 14,
        h: 50,
      };
      const { wire } = arrow(connector(source, target, 0, 0, { start: 0, end: index * 32 }));
      control.style.left = source.x + "px";
      control.style.top = source.y + "px";
      control.style.width = source.w + "px";
      control.style.height = source.h + "px";
      wrap.prepend(wire);
    } else {
      control.style.left = target.x + target.w / 2 - 9 + "px";
      control.style.top = target.y - target.h / 2 + 3 + "px";
    }
    layer.append(wrap);
  }
}
