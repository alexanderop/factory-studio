import { UiSchema } from "@effect/ui";
import { Schema } from "effect";
import { Run } from "./simulation";
import { scopeAt, validate } from "./factory";
export const Model = Schema.Struct({
  text: Schema.String,
  visible: Schema.String,
  past: Schema.Array(Schema.String),
  future: Schema.Array(Schema.String),
  run: Schema.NullOr(Run),
  speed: Schema.Number,
  scope: Schema.Array(Schema.String),
  menu: Schema.Boolean,
  gallery: Schema.Boolean,
  guide: Schema.NullOr(
    Schema.Struct({ page: Schema.Number, step: Schema.Number, search: Schema.String }),
  ),
  file: Schema.String,
  fileBody: Schema.String,
  query: Schema.String,
  filter: Schema.String,
  errors: Schema.Boolean,
  addRequest: Schema.Number,
  completeRequest: Schema.Number,
  line: Schema.Number,
  revision: Schema.Number,
  mobileCanvas: Schema.Boolean,
  copied: Schema.String,
  fullscreen: Schema.Boolean,
});
export type Model = typeof Model.Type;
export const Msg = UiSchema.TaggedEnum({
  Edit: { text: Schema.String },
  Replace: { text: Schema.String },
  Undo: {},
  Redo: {},
  Play: {},
  Stop: {},
  Step: {},
  Answer: { answer: Schema.String },
  Speed: {},
  OpenScope: { scope: Schema.Array(Schema.String) },
  Line: { line: Schema.Number },
  AddStage: {},
  Examples: {},
  Guide: { page: Schema.Number },
  GuideStep: { step: Schema.Number },
  GuideSearch: { search: Schema.String },
  CopySample: { text: Schema.String },
  CloseGuide: {},
  CloseLibrary: {},
  File: { name: Schema.String },
  FileLoaded: { name: Schema.String, content: Schema.String },
  Search: { query: Schema.String },
  Filter: { filter: Schema.String },
  Menu: {},
  Errors: {},
  TogglePanel: {},
  Fullscreen: {},
  Copy: {},
  Complete: {},
  Copied: { label: Schema.String },
  Download: {},
});
export type Send = (event: typeof Msg.Type) => void;
export function updated(model: Model, text: string) {
  const valid = validate(text).data;
  return {
    text,
    visible: valid ? text : model.visible,
    run: null,
    revision: model.revision + 1,
    line: 0,
    menu: false,
    errors: !valid,
    scope: valid && !scopeAt(valid, model.scope) ? [] : model.scope,
  };
}
