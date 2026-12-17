import { optionSelect, stageSelect } from "./stageSelect";
import { button, el } from "./dom";
import { branches, title, type Gate, type Scope, type Target } from "./factory";
import { svg, type Icon } from "./icons";

export function field(label: string, value = "", area = false) {
  const wrap = el("label", "", label);
  const input = area ? el("textarea") : el("input");
  input.value = value;
  input.required = true;
  wrap.append(input);
  return { wrap, input };
}

function group(label: string, glyph: Icon, action: string, onAdd: () => void) {
  const section = el("section", "rule-section");
  section.setAttribute("aria-label", label);
  const head = el("div", "rule-head");
  const count = el("span", "rule-count");
  const list = el("div", "rule-list");
  const hint = el("p", "rule-hint");
  const add = button(action, "Plus", onAdd, "add-rule");
  head.append(svg(glyph), el("strong", "", label), count, add);
  section.append(head, hint, list);
  return { section, list, hint, count, add };
}

// These are editing shortcuts. Only an unconditional route has special YAML syntax.
const always = { label: "Always", icon: "ArrowRight" } as const;
const custom = { label: "Custom condition", icon: "Pencil", finish: true } as const;
const outcomes = [
  { label: "Succeeded", icon: "CircleCheck" },
  { label: "Failed", icon: "CircleAlert" },
  { label: "Approved", icon: "Check" },
  { label: "Changes requested", icon: "RotateCcw" },
  { label: "Blocked", icon: "LockKeyhole" },
] as const;

function conditionField(when: string) {
  const wrap = el("div", "condition-field");
  const input = el("textarea");
  input.rows = 1;
  input.placeholder = "Choose or type…";
  input.oninput = () => input.setCustomValidity("");
  let mode: typeof always | typeof custom | (typeof outcomes)[number] = when
    ? (outcomes.find((o) => o.label === when) ?? custom)
    : always;
  input.value = mode === custom ? when : "";
  let multiple: boolean | undefined;
  let focusTarget: HTMLElement = input;

  function setMultiple(required: boolean) {
    if (multiple === required) return;
    multiple = required;
    if (required && mode === always) {
      mode = custom;
      input.value = "";
    }
    if (!required && mode === custom && !input.value.trim()) mode = always;
    const choices = required ? [...outcomes, custom] : [always, ...outcomes, custom];
    const menu = optionSelect(
      "When",
      choices,
      choices.indexOf(mode),
      (o) => svg(o.icon),
      (choice) => {
        mode = choice;
        sync();
        if (mode === custom) input.focus();
      },
    );
    input.id = menu.control.id + "-custom";
    menu.wrap.classList.add("when-select");
    menu.wrap.append(input);
    wrap.replaceChildren(menu.wrap);
    function sync() {
      const editing = mode === custom;
      input.hidden = input.disabled = !editing;
      input.required = editing;
      input.setCustomValidity("");
      menu.wrap.classList.toggle("writing-condition", editing);
      menu.caption.htmlFor = editing ? input.id : menu.control.id;
      if (editing) menu.control.setAttribute("aria-label", "Choose condition");
      else menu.control.removeAttribute("aria-label");
      focusTarget = editing ? input : menu.control;
    }
    sync();
  }
  return {
    wrap,
    setMultiple,
    focus: () => focusTarget.focus(),
    get value() {
      if (mode === always) return "";
      if (mode !== custom) return mode.label;
      return input.value === when ? when : input.value.trim();
    },
    reportEmpty() {
      if (mode !== custom || input.value.trim()) return false;
      input.setCustomValidity("Enter a condition or choose one from the menu.");
      input.reportValidity();
      return true;
    },
  };
}

export function transitionEditor(scope: Scope, name: string) {
  const stage = scope.stages[name];
  const targets = [...Object.keys(scope.stages), ...(stage ? ["end"] : [])];
  const original = branches(stage?.to ?? scope.start.to);
  const rows: ReturnType<typeof makeRow>[] = [];
  const { section, list, hint, count } = group("Transitions", "GitBranch", "Add transition", () => {
    const row = makeRow(targets.at(-1) ?? "end", "");
    rows.push(row);
    list.append(row.root);
    refresh();
    (rows.find((r) => !r.rule.value.trim()) ?? row).rule.focus();
  });
  function refresh() {
    count.textContent = String(rows.length);
    hint.hidden = rows.length === 1;
    hint.textContent =
      "Conditions are checked in order. Choose a suggestion or write your own for each path.";
    rows.forEach(({ root, rule, up, down, remove, number }, i) => {
      root.setAttribute("aria-label", "Transition " + (i + 1));
      number.textContent = String(i + 1);
      up.disabled = i === 0;
      down.disabled = i === rows.length - 1;
      remove.disabled = rows.length === 1;
      remove.title = remove.disabled ? "At least one transition is required" : "Remove transition";
      rule.setMultiple(rows.length > 1);
    });
  }
  function makeRow(target: string, when: string, index?: number) {
    const root = el("div", "transition-row");
    root.setAttribute("role", "group");
    const number = el("span", "rule-index");
    const rule = conditionField(when);
    const choice = stageSelect(
      "Go to",
      scope,
      targets.map((key) => {
        const label = scope.stages[key]?.displayName || title(key);
        return {
          stage: key,
          label,
          ...(label !== title(key) && { detail: key }),
          finish: key === "end",
        };
      }),
      targets.indexOf(target),
    );
    function move(delta: number) {
      const i = rows.indexOf(row);
      const other = rows[i + delta];
      if (!other) return;
      rows.splice(i, 1);
      rows.splice(i + delta, 0, row);
      if (delta < 0) other.root.before(root);
      else other.root.after(root);
      refresh();
      const direction = delta < 0 ? up : down;
      (direction.disabled ? rule : direction).focus();
    }
    const up = button("Move transition up", "ChevronUp", () => move(-1));
    const down = button("Move transition down", "ChevronDown", () => move(1));
    const remove = button("Remove transition", "X", () => {
      const i = rows.indexOf(row);
      rows.splice(i, 1);
      root.remove();
      refresh();
      (rows[i] ?? rows[i - 1]).rule.focus();
    });
    const controls = el("div", "rule-controls");
    controls.append(up, down, remove);
    root.append(number, rule.wrap, svg("ArrowRight"), choice.wrap, controls);
    const row = {
      root,
      rule,
      choice,
      up,
      down,
      remove,
      number,
      original: index === undefined ? undefined : original[index],
    };
    return row;
  }
  original.forEach((edge, i) => {
    const row = makeRow(edge.stage, edge.when, i);
    rows.push(row);
    list.append(row.root);
  });
  refresh();
  return {
    section,
    read(): Target | undefined {
      if (rows.some((row) => row.rule.reportEmpty())) return;
      const edges = rows.map((row) => ({
        ...row.original,
        stage: row.choice.value,
        when: row.rule.value,
      }));
      return edges.length === 1 && !edges[0].when ? edges[0].stage : edges;
    },
  };
}

type GateField = HTMLInputElement | HTMLTextAreaElement;
type GateRow = {
  root: HTMLDetailsElement;
  key: GateField;
  prompt: GateField;
  outputs: GateField;
  when: GateField;
  gate: Gate;
};

export function gateEditor(initial: Record<string, Gate> = {}) {
  const rows: GateRow[] = [];
  const { section, list, hint, count, add } = group(
    "Human gates",
    "LockKeyhole",
    "Add gate",
    () => {
      let name = "approval";
      for (let i = 2; rows.some((row) => row.key.value === name); i++) name = "approval-" + i;
      const row = makeGate(name, {
        prompt: "Approve this work?",
        outputs: "Approved or changes requested.",
      });
      row.root.open = true;
      row.key.select();
    },
  );
  hint.textContent = "Add a gate to pause this stage for a human response.";
  function refresh() {
    count.textContent = String(rows.length);
    hint.hidden = !!rows.length;
    for (const row of rows) row.key.setCustomValidity("");
  }
  function makeGate(name: string, gate: Gate): GateRow {
    const root = el("details", "gate-editor");
    const summary = el("summary");
    const label = el("strong");
    const preview = el("span");
    summary.append(svg("ChevronDown"), label, preview);
    const { wrap: keyWrap, input: key } = field("Gate name", name);
    const when = field("When (optional)", gate.when, true);
    if (when.input instanceof HTMLTextAreaElement) when.input.rows = 1;
    when.input.required = false;
    when.input.placeholder = "Always";
    const prompt = field("Review prompt", gate.prompt, true);
    const outputs = field("Expected response", gate.outputs, true);
    const sync = () => {
      label.textContent = key.value || "Untitled gate";
      preview.textContent = prompt.input.value;
    };
    key.oninput = () => {
      refresh();
      sync();
    };
    prompt.input.oninput = sync;
    root.addEventListener(
      "invalid",
      () => {
        root.open = true;
      },
      true,
    );
    const remove = button(
      "Remove gate",
      "Trash2",
      () => {
        rows.splice(rows.indexOf(row), 1);
        root.remove();
        refresh();
        add.focus();
      },
      "danger",
    );
    const fields = el("div", "gate-fields");
    fields.append(keyWrap, when.wrap, prompt.wrap, outputs.wrap, remove);
    root.append(summary, fields);
    root.ontoggle = () => {
      if (root.open && !root.querySelector(":invalid")) root.scrollIntoView({ block: "nearest" });
    };
    const row = { root, key, prompt: prompt.input, outputs: outputs.input, when: when.input, gate };
    rows.push(row);
    list.append(root);
    sync();
    refresh();
    return row;
  }
  for (const [name, gate] of Object.entries(initial)) makeGate(name, gate);
  refresh();
  return {
    section,
    read() {
      const entries = new Map<string, Gate>();
      for (const { root, key, prompt, outputs, when, gate } of rows) {
        const name = key.value.trim();
        if (!name || entries.has(name)) {
          root.open = true;
          key.setCustomValidity("Choose a unique gate name.");
          key.reportValidity();
          return;
        }
        const value = { ...gate, prompt: prompt.value, outputs: outputs.value };
        if (when.value.trim()) value.when = when.value;
        else delete value.when;
        entries.set(name, value);
      }
      return Object.fromEntries(entries);
    },
  };
}
