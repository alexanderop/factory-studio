import { iconPicker } from "./art/picker";
import { findExample } from "./warp/library";
import { button, el } from "./dom";
import { title, validate, type Hook, type Scope, type Stage, type Target } from "./factory";
import { svg } from "./icons";
import { stageSelect } from "./stageSelect";
import { field, gateEditor, transitionEditor } from "./inspectorRules";
import "./inspector.css";
import { Msg, type Send } from "./model";
import { insertStage, insertionPoints, removeStage, updateStage } from "./edits";

function hookSummary(defaults: Hook[], required: Hook[]) {
  const box = el("details", "hook-summary");
  box.append(el("summary", "", "Hook sources · " + (defaults.length + required.length)));
  for (const [label, hooks] of [
    ["Worker defaults · can be replaced", defaults],
    ["Factory · always appended", required],
  ] as const) {
    if (!hooks.length) continue;
    box.append(el("strong", "", label));
    for (const hook of hooks) {
      const repo = hook.repository;
      const path = repo ? repo.owner + "/" + repo.name + "/" + hook.path : hook.path;
      box.append(
        el("code", "", path),
        el(
          "div",
          "",
          [
            hook.format,
            hook.strict ? "strict" : "non-strict",
            hook.allowDeferred && "deferred allowed",
            "onAsk: " + (hook.onAsk ?? "deny"),
          ]
            .filter(Boolean)
            .join(" · "),
        ),
      );
    }
  }
  box.append(
    el(
      "p",
      "",
      "New in 0.2.0. Studio lists the sources in factory.yaml. The runtime reads worker overrides and runs the checks. If nobody can answer a hook, deny blocks the action and fail_run also ends the run.",
    ),
  );
  return box;
}

export function openInspector(
  text: string,
  path: readonly string[],
  scope: Scope | undefined,
  name: string,
  send: Send,
  insertAt?: number,
) {
  const dialog = el("dialog", "stage-dialog"),
    form = el("form", "inspector"),
    head = el("div", "dialog-head");
  const s = scope?.stages[name];
  const close = () => dialog.close();
  const heading = name === "start" ? "Edit start" : name ? "Edit stage" : "Add stage";
  dialog.setAttribute("aria-label", name ? "Edit " + (s?.displayName ?? title(name)) : heading);
  head.append(svg(name === "start" ? "Play" : "Layers"), el("strong", "", heading));
  if (name) {
    const key = el("code", "stage-key", [...path, name].join(" / "));
    key.title = "YAML path · " + key.textContent;
    head.append(key);
  }
  head.append(button("Close", "X", close));
  const body = el("div", "fields"),
    foot = el("div", "dialog-foot"),
    error = el("p", "form-error");
  const submit = el("button", "primary", name ? "Save changes" : "Add stage");
  error.setAttribute("role", "alert");
  submit.type = "submit";
  submit.prepend(svg(name ? "Check" : "Plus"));
  submit.title = "Save with Ctrl + Enter or ⌘ + Enter";
  form.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  form.oninput = () => {
    error.textContent = "";
  };
  foot.append(el("div", "grow"), button("Cancel", null, close, "secondary"), submit);
  form.append(head, body, error, foot);
  dialog.append(form);
  document.body.append(dialog);
  dialog.onclose = () => dialog.remove();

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
  const reference = field("Shared blueprint", s?.extends);
  const worker = field("Worker", s?.worker ?? foreman ?? "task-worker");
  const prompt = field(
    typeof s?.prompt === "object" ? "Prompt file" : "Prompt",
    typeof s?.prompt === "string" ? s.prompt : (s?.prompt?.file ?? ""),
    typeof s?.prompt !== "object",
  );
  const picker = iconPicker(name, id.input, s?.["x-studio-icon"], !!s?.stages || !!s?.extends);
  if (name !== "start") {
    id.input.placeholder = "e.g. Run tests";
    const identity = el("div", "stage-identity");
    const assignment = s?.extends ? reference : worker;
    assignment.wrap.className = "stage-assignment";
    assignment.wrap.append(svg(s?.extends ? "Layers" : "Bot"));
    if (!s?.extends && scope) {
      const options = el("datalist");
      options.id = "stage-workers";
      for (const value of new Set([
        scope.worker,
        ...Object.values(scope.stages).map((stage) => stage.worker),
      ])) {
        if (value) options.append(new Option(value, value));
      }
      worker.input.setAttribute("list", options.id);
      form.append(options);
    }
    identity.append(picker.root, id.wrap, assignment.wrap);
    body.append(identity);
    if (s?.extends)
      body.append(
        el(
          "p",
          "import-note",
          "New in 0.2.0. This stage imports a workflow. Edit overrides in YAML. Choose Simulate return during playback to follow its outgoing route.",
        ),
      );
    else if (!s?.stages) {
      const area = el("div", "stage-prompt");
      area.append(prompt.wrap);
      if (prompt.input instanceof HTMLTextAreaElement) {
        prompt.input.placeholder = "Describe what the worker should do and what to return.";
        const expand = button("Expand prompt", "Maximize", () => {
          const large = area.classList.toggle("expanded");
          expand.title = large ? "Shrink prompt" : "Expand prompt";
          expand.setAttribute("aria-label", expand.title);
          expand.setAttribute("aria-expanded", String(large));
          expand.replaceChildren(svg(large ? "Minimize" : "Maximize"));
          prompt.input.focus({ preventScroll: true });
          area.scrollIntoView({ block: "nearest" });
        });
        expand.setAttribute("aria-expanded", "false");
        area.append(expand);
      }
      body.append(area);
    } else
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
  if (data?.hooks?.length || data?.workerDefaults?.hooks?.length)
    body.append(hookSummary(data.workerDefaults?.hooks ?? [], data.hooks ?? []));
  if (!name) {
    const points = scope ? insertionPoints(scope) : [];
    const where =
      scope && points.length
        ? stageSelect(
            "Insert between",
            scope,
            points.map((p) => ({
              stage: p.stage,
              label: title(p.from) + " → " + title(p.stage) + (p.when ? " · " + p.when : ""),
            })),
            insertAt ??
              Math.max(
                0,
                points.findLastIndex((p) => p.stage === "end"),
              ),
          )
        : undefined;
    if (where) body.append(where.wrap);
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
          where ? points[where.selectedIndex] : undefined,
          foreman,
          picker.value(),
        ),
      );
    };
  } else if (scope) {
    const transitions = transitionEditor(scope, name);
    body.append(transitions.section);
    const gates = s && gateEditor(s.gates);
    if (s && gates) {
      body.append(gates.section);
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
      const to = transitions.read();
      if (!to) return;
      const values: Partial<Stage> & { to: Target } = { to };
      if (s && gates) {
        if (picker.changed()) values["x-studio-icon"] = picker.value() ?? null;
        if (id.input.value !== (s.displayName ?? title(name))) values.displayName = id.input.value;
        if (s.extends !== undefined) {
          if (reference.input.value !== s.extends) values.extends = reference.input.value;
        } else if (worker.input.value !== s.worker) values.worker = worker.input.value;
        if (
          !s.extends &&
          !s.stages &&
          prompt.input.value !== (typeof s.prompt === "object" ? s.prompt.file : s.prompt)
        )
          values.prompt =
            typeof s.prompt === "object"
              ? { ...s.prompt, file: prompt.input.value }
              : prompt.input.value;
        const entries = gates.read();
        if (!entries) return;
        if (Object.keys(entries).length) values.gates = entries;
        else if (s.gates) Object.assign(values, { gates: null });
      }
      apply(updateStage(text, path, name, values));
    };
  }
  head.tabIndex = -1;
  head.autofocus = !!name;
  dialog.showModal();
  if (!name) id.input.focus();
}
