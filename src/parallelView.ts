import { button, el } from "./dom";
import { title, type Scope } from "./factory";
import type { Box, Lane, Parallel, laneGeometry } from "./parallel";

type Geometry = ReturnType<typeof laneGeometry>;
const palette = ["#6bbaff", "#b39aff", "#59d5b3", "#f7b76b", "#f497bf"];

export function drawColumns(
  layer: HTMLElement,
  graph: Parallel,
  geometry: Geometry,
  focus: (lane?: Lane) => void,
) {
  const single = geometry.columns.length === 1;
  for (const { lane, x, y, w, h } of geometry.columns) {
    const index = graph.lanes.indexOf(lane);
    const column = el("div", "lane");
    column.style.setProperty("--accent", palette[index % palette.length]);
    Object.assign(column.style, {
      left: x - w / 2 + "px",
      top: y + "px",
      width: w + "px",
      height: h + "px",
    });
    const header = button(
      single ? "Show all branches" : "Focus " + lane.label,
      single ? "Minimize" : "Maximize",
      () => focus(single ? undefined : lane),
    );
    header.className = "lane-title";
    const { condition } = lane;
    if (condition) {
      header.dataset.hint = condition;
      header.setAttribute("aria-description", condition);
    }
    header.prepend(el("span", "", lane.label));
    column.append(header);
    if (single) {
      for (const step of [-1, 1]) {
        const next = graph.lanes[(index + step + graph.lanes.length) % graph.lanes.length];
        const move = button(
          (step < 0 ? "Previous branch · " : "Next branch · ") + next.label,
          "ArrowRight",
          () => focus(next),
        );
        move.classList.add(step < 0 ? "previous" : "next");
        column.append(move);
      }
    }
    layer.append(column);
  }
}

export function routeBadge(
  layer: HTMLElement,
  graph: Parallel,
  scope: Scope,
  from: Box,
  key: string,
  target: string,
  when: string,
  back: boolean,
  live: boolean,
  insert: () => void,
) {
  const exit = graph.exits.includes(target);
  const label =
    key === graph.trunk.at(-1) && !exit
      ? title(target)
      : (scope.stages[target]?.displayName ?? title(target));
  const description = "Insert stage between " + title(key) + " and " + title(target);
  const badge = button(
    description,
    back ? "RotateCcw" : exit ? "CircleAlert" : "GitBranch",
    insert,
  );
  badge.className =
    "route-badge " + (back ? "return" : exit ? "exit" : "shortcut") + (live ? " live" : "");
  badge.append(el("span", "", back && from.w > 260 && when ? when + " → " + label : label));
  if (from.w > 260) badge.classList.add("wide");
  badge.dataset.hint = (when ? when + " → " : "") + title(target);
  badge.setAttribute("aria-description", badge.dataset.hint);
  let group = layer.lastElementChild;
  if (!(group instanceof HTMLElement) || group.dataset.from !== key) {
    const stack = el("div", "route-badges");
    stack.dataset.from = key;
    stack.style.left = from.x + from.w / 2 - 8 + "px";
    stack.style.top = from.y + "px";
    layer.append(stack);
    group = stack;
  }
  group.append(badge);
  return badge;
}
