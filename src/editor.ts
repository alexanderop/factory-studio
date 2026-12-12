import { EditorView, lineNumbers, keymap, Decoration, highlightActiveLine } from "@codemirror/view";
import { startCompletion } from "@codemirror/autocomplete";
import { EditorState, StateEffect, StateField } from "@codemirror/state";
import { syntaxHighlighting, HighlightStyle, indentUnit, foldGutter } from "@codemirror/language";
import { defaultKeymap, indentWithTab } from "@codemirror/commands";
import { yaml } from "@codemirror/lang-yaml";
import { tags } from "@lezer/highlight";
import { factoryLanguage } from "./yaml/extension";
import { validate } from "./factory";
import { Msg, type Send } from "./model";

export const draftKey = "factory-studio.draft.v1";
const highlight = HighlightStyle.define([
  { tag: tags.propertyName, color: "#ac9bff" },
  { tag: tags.content, color: "#92dcca" },
  { tag: tags.string, color: "#f3bf85" },
  { tag: tags.separator, color: "#9798af" },
  { tag: [tags.punctuation, tags.brace, tags.squareBracket], color: "#a4a4b9" },
  { tag: [tags.meta, tags.typeName, tags.labelName, tags.keyword], color: "#ff9fb2" },
  { tag: [tags.attributeValue, tags.special(tags.string)], color: "#ffc58b" },
  { tag: tags.comment, color: "#9295a6", fontStyle: "italic" },
]);
const markLine = StateEffect.define<number>();
const marks = StateField.define({
  create: () => Decoration.none,
  update: (old, tr) => {
    const mark = tr.effects.find((e) => e.is(markLine));
    if (!mark && !tr.docChanged) return old;
    const doc = tr.state.doc;
    const ranges = [...new Set(validate(doc.toString()).issues.map((i) => i.line))].map((n) =>
      Decoration.line({ class: "bad-line" }).range(
        doc.line(Math.min(doc.lines, Math.max(1, n))).from,
      ),
    );
    if (mark && mark.value > 0 && mark.value <= doc.lines)
      ranges.push(Decoration.line({ class: "marked-line" }).range(doc.line(mark.value).from));
    return Decoration.set(ranges, true);
  },
  provide: (field) => EditorView.decorations.from(field),
});
export function createEditor(parent: HTMLElement, send: Send) {
  let writing = false;
  const editor = new EditorView({
    parent,
    state: EditorState.create({
      extensions: [
        EditorView.contentAttributes.of({
          "aria-label": "Factory YAML",
          spellcheck: "false",
          autocorrect: "off",
        }),
        lineNumbers(),
        foldGutter({
          markerDOM: (open) => {
            const span = document.createElement("span");
            span.textContent = open ? "⌄" : "›";
            return span;
          },
        }),
        EditorView.lineWrapping,
        yaml(),
        factoryLanguage,
        EditorState.allowMultipleSelections.of(true),
        syntaxHighlighting(highlight),
        marks,
        highlightActiveLine(),
        indentUnit.of("  "),
        keymap.of([
          {
            key: "Mod-z",
            run: () => {
              send(Msg.Undo());
              return true;
            },
          },
          {
            key: "Mod-Shift-z",
            run: () => {
              send(Msg.Redo());
              return true;
            },
          },
          indentWithTab,
          ...defaultKeymap,
        ]),
        EditorView.updateListener.of((u) => {
          if (u.docChanged && !writing) send(Msg.Edit({ text: u.state.doc.toString() }));
        }),
        EditorView.theme({}, { dark: true }),
      ],
    }),
  });
  let last = -1;
  let lastCompletion = 0;
  let previous: string | undefined;
  return {
    update: ({
      text,
      shared,
      line,
      revision,
      completeRequest,
    }: {
      text: string;
      shared: boolean;
      line: number;
      revision: number;
      completeRequest: number;
    }) => {
      if (!shared && previous !== undefined && previous !== text) {
        try {
          localStorage.setItem(draftKey, text);
        } catch {
          send(Msg.Copied({ label: "Could not save draft" }));
        }
      }
      previous = text;
      writing = true;
      try {
        if (text !== editor.state.doc.toString())
          editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: text } });
        if (lastCompletion !== completeRequest) {
          lastCompletion = completeRequest;
          editor.focus();
          startCompletion(editor);
        }
        if (last !== revision) {
          const doc = editor.state.doc;
          const effects: StateEffect<unknown>[] = [markLine.of(line)];
          if (line > 0 && line <= doc.lines)
            effects.push(EditorView.scrollIntoView(doc.line(line).from, { y: "center" }));
          editor.dispatch({ effects });
          last = revision;
        }
      } finally {
        writing = false;
      }
    },
    destroy: () => editor.destroy(),
  };
}
