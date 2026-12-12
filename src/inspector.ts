import { iconPicker } from "./art/picker";
import { findExample } from "./warp/library";
import { button, el } from "./dom";
import {
  branches,
  title,
  validate,
  type Gate,
  type Scope,
  type Stage,
  type Target,
} from "./factory";
import { Msg, type Send } from "./model";
import { insertStage, insertionPoints, removeStage, updateStage } from "./edits";

function field(label: string, value = "", area = false) {
  const wrap = el("label", "", label);
  const input = area ? el("textarea") : el("input");
  input.value = value;
  input.required = true;
  wrap.append(input);
  return { wrap, input };
}
function select(label: string, items: string[], value: string) {
  const wrap = el("label", "", label);
  const input = el("select");
  for (const item of items) input.add(new Option(item, item));
  input.value = value;
  wrap.append(input);
  return { wrap, input };
}
export function openInspector(
  text: string,
  path: readonly string[],
  scope: Scope | undefined,
  name: string,
  send: Send,
  insertAt?: number,
) {
  const dialog = el("dialog"),
    form = el("form", "inspector"),
    head = el("div", "dialog-head");
  const s = scope?.stages[name];
  const close = () => dialog.close();
  head.append(
    el("strong", "", name ? "Edit " + (s?.displayName ?? title(name)) : "Add stage"),
    button("Close", "X", close),
  );
  const body = el("div", "fields"),
    foot = el("div", "dialog-foot"),
    error = el("p", "form-error");
  const submit = el("button", "primary", name ? "Save changes" : "Add stage");
  submit.type = "submit";
  foot.append(el("div", "grow"), button("Cancel", null, close, "secondary"), submit);
  form.append(head, body, error, foot);
  dialog.append(form);
  document.body.append(dialog);
  dialog.onclose = () => dialog.remove();
  dialog.onclick = (e) => {
    if (e.target === dialog) close();
  };
  const apply = (value: string) => {
    const report = validate(value);
    if (!report.data) {
      error.textContent = report.issues[0]?.message ?? "Invalid edit";
      return;
    }
    send(Msg.Edit({ text: value }));
    close();
  };
  const id = field(name ? "Display name" : "Stage name", s?.displayName ?? title(name));
  const data = validate(text).data;
  const foreman =
    data?.schemaVersion === "v1alpha1"
      ? findExample(data.name)
          ?.files.find((f) => f.detail === "FOREMAN")
          ?.name.split("/")[1]
      : undefined;
  const worker = field("Worker", s?.worker ?? foreman ?? "task-worker");
  const prompt = field(
    typeof s?.prompt === "object" ? "Prompt file" : "Prompt",
    typeof s?.prompt === "string" ? s.prompt : (s?.prompt?.file ?? ""),
    true,
  );
  const picker = iconPicker(name, id.input, s?.["x-studio-icon"], !!s?.stages);
  if (name !== "start") {
    id.input.placeholder = "e.g. Run tests";
    const identity = el("div", "stage-identity");
    identity.append(picker.root, id.wrap);
    body.append(identity, worker.wrap);
    if (!s?.stages) body.append(prompt.wrap);
    else
      body.append(
        button(
          "Open nested workflow",
          "Layers",
          () => {
            close();
            send(Msg.OpenScope({ scope: [...path, name] }));
          },
          "secondary",
        ),
      );
  }
  if (!name) {
    const points = scope ? insertionPoints(scope) : [];
    const labels = points.map(
      (p) => title(p.from) + " → " + title(p.stage) + (p.when ? " · " + p.when : ""),
    );
    const where = select(
      "Insert between",
      labels,
      labels.findLast((_, i) => points[i].stage === "end") ?? labels[0],
    );
    if (insertAt !== undefined) where.input.selectedIndex = insertAt;
    if (points.length) body.append(where.wrap);
    form.onsubmit = (e) => {
      e.preventDefault();
      const key = id.input.value.trim().toLowerCase().replace(/\s+/g, "-");
      if (
        validate(text).lines.has(key) ||
        ["start", "end", "foreman"].includes(key) ||
        !key ||
        key.includes("/")
      ) {
        error.textContent = "Choose a unique, non-reserved stage name without a slash.";
        return;
      }
      apply(
        insertStage(
          text,
          path,
          key,
          worker.input.value.trim(),
          prompt.input.value.trim(),
          points[where.input.selectedIndex],
          foreman,
          picker.value(),
        ),
      );
    };
  } else if (scope) {
    const route = el("div", "routes");
    const available = [...Object.keys(scope.stages), ...(s ? ["end"] : [])];
    const addRoute = (target: string, when: string, index?: number) => {
      const row = el("div", "route");
      if (index !== undefined) row.dataset.index = String(index);
      const choice = select("To", available, target);
      const rule = field("When", when);
      rule.input.required = false;
      rule.input.placeholder = "Always";
      row.append(
        choice.wrap,
        rule.wrap,
        button("Remove transition", "X", () => row.remove()),
      );
      route.append(row);
    };
    const original = branches(s?.to ?? scope.start.to);
    original.forEach((edge, i) => addRoute(edge.stage, edge.when, i));
    body.append(
      el("strong", "", "Transitions"),
      route,
      button("Add transition", "Plus", () => addRoute(available.at(-1) ?? "end", ""), "secondary"),
    );
    const gates = el("div", "routes");
    const addGate = (key: string, gate: Gate) => {
      const row = el("div", "gate-fields");
      const when = field("When (optional)", gate.when);
      when.input.required = false;
      row.append(
        field("Gate name", key).wrap,
        field("Review prompt", gate.prompt).wrap,
        field("Expected response", gate.outputs).wrap,
        when.wrap,
        button("Remove gate", "Trash2", () => row.remove(), "secondary"),
      );
      gates.append(row);
    };
    if (s) {
      for (const [key, gate] of Object.entries(s.gates ?? {})) addGate(key, gate);
      body.append(
        el("strong", "", "Human gates"),
        gates,
        button(
          "Add gate",
          "Plus",
          () =>
            addGate("approval", {
              prompt: "Approve this work?",
              outputs: "Approved or changes requested.",
            }),
          "secondary",
        ),
      );
      foot.prepend(
        button(
          "Delete stage",
          "Trash2",
          () => {
            if (
              confirm(
                "Delete " +
                  name +
                  " and reconnect incoming transitions to its first available target?",
              )
            )
              apply(removeStage(text, path, scope, name));
          },
          "danger",
        ),
      );
    }
    form.onsubmit = (e) => {
      e.preventDefault();
      const edges = Array.from(route.querySelectorAll<HTMLElement>(".route"), (row) => ({
        ...original[Number(row.dataset.index)],
        stage: row.querySelector("select")?.value ?? "",
        when: row.querySelector("input")?.value.trim() ?? "",
      }));
      if (!edges.length || (edges.length > 1 && edges.some((edge) => !edge.when))) {
        error.textContent = "Add a transition. For multiple paths, enter a condition for each.";
        return;
      }
      const to: Target = edges.length === 1 && !edges[0].when ? edges[0].stage : edges;
      const values: Partial<Stage> & { to: Target } = { to };
      if (s) {
        if (picker.changed()) values["x-studio-icon"] = picker.value() ?? null;
        if (id.input.value !== (s.displayName ?? title(name))) values.displayName = id.input.value;
        if (worker.input.value !== s.worker) values.worker = worker.input.value;
        if (
          !s.stages &&
          prompt.input.value !== (typeof s.prompt === "object" ? s.prompt.file : s.prompt)
        )
          values.prompt =
            typeof s.prompt === "object"
              ? { ...s.prompt, file: prompt.input.value }
              : prompt.input.value;
        const entries = Array.from(gates.children, (row) => {
          const [key, prompt, outputs, when] = Array.from(
            row.querySelectorAll("input"),
            (i) => i.value,
          );
          const previous = { ...s.gates?.[key] };
          delete previous.when;
          return [key, { ...previous, prompt, outputs, ...(when ? { when } : {}) }] as const;
        });
        if (new Set(entries.map(([k]) => k)).size !== entries.length) {
          error.textContent = "Use unique gate names.";
          return;
        }
        if (entries.length) values.gates = Object.fromEntries(entries);
        else if (s.gates) Object.assign(values, { gates: null });
      }
      apply(updateStage(text, path, name, values));
    };
  }
  dialog.showModal();
  id.input.focus();
}
