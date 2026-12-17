import { stringify } from "yaml";
import { scopeAt, validate, type Factory } from "../factory";
import { releaseNotes } from "../guide/chapters";

export const demoReference = "warp/demo-release-notes@1.0.0";

// Only the two inputs taught in this example are supported. Never substitute
// a bundled graph for another component or silently drop a customization.
function onlyKeys(value: object | undefined, ...keys: string[]) {
  return Object.keys(value ?? {}).every((key) => keys.includes(key));
}

const original = validate(releaseNotes).data;
const base = original && scopeAt(original, []);

export function releaseDemo(factory: Factory) {
  const ref = factory.blueprint;
  if (!ref || !("extends" in ref) || ref.extends !== demoReference) return;
  const gate = ref.gateOverrides?.review?.signoff;
  if (
    !onlyKeys(ref, "extends", "staffing", "gateOverrides") ||
    !onlyKeys(ref.staffing, "review") ||
    !onlyKeys(ref.gateOverrides, "review") ||
    !onlyKeys(ref.gateOverrides?.review, "signoff") ||
    gate === null ||
    !onlyKeys(gate, "prompt")
  )
    return;
  const review = base?.stages.review;
  const signoff = review?.gates?.signoff;
  if (!base || !signoff || !review?.worker) return;
  const worker = ref.staffing?.review ?? review.worker;
  const question = gate?.prompt ?? signoff.prompt;
  const blueprint = {
    ...base,
    stages: {
      ...base.stages,
      review: {
        ...review,
        worker,
        gates: { ...review.gates, signoff: { ...signoff, prompt: question } },
      },
    },
  };
  const text =
    "# Playable copy of the bundled Release notes demo. Undo restores the import.\n" +
    stringify({ ...factory, name: factory.name + " (expanded)", blueprint });
  return {
    worker,
    question,
    originalWorker: review.worker,
    originalQuestion: signoff.prompt,
    baseYaml: stringify({ blueprint: base }),
    text,
  };
}
