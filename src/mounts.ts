import { Mount } from "@effect/ui";
import { Effect, Queue, Schema, Stream } from "effect";
import { createEditor } from "./editor";
import { createCanvas } from "./canvas";
import { Model, Msg, type Send } from "./model";
function attach<A>(
  node: HTMLElement,
  changes: Stream.Stream<A>,
  factory: (node: HTMLElement, send: Send) => { update: (value: A) => void; destroy: () => void },
) {
  return Stream.callback<typeof Msg.Type>(
    Effect.fnUntraced(function* (queue) {
      const widget = yield* Effect.acquireRelease(
        Effect.sync(() => factory(node, (event) => Queue.offerUnsafe(queue, event))),
        (instance) => Effect.sync(() => instance.destroy()),
      );
      yield* Stream.runForEach(changes, (args) => Effect.sync(() => widget.update(args))).pipe(
        Effect.forkScoped,
      );
    }),
  );
}
export const Editor = Mount.makeStream(
  "Editor",
  {
    args: {
      text: Schema.String,
      shared: Schema.Boolean,
      line: Schema.Number,
      revision: Schema.Number,
      completeRequest: Schema.Number,
    },
  },
  (node: HTMLElement, _, changes) => attach(node, changes, createEditor),
);
export const Canvas = Mount.makeStream(
  "Canvas",
  { args: Model.fields },
  (node: HTMLElement, _, changes) => attach(node, changes, createCanvas),
);
