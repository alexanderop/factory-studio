import extension from "./extend-release-notes.yaml?raw";
import hooks from "./release-hooks.yaml?raw";
import stage from "./shared-stage.yaml?raw";
import shared from "./shared-blueprint.yaml?raw";

export const currentExamples = [
  {
    id: "release-hooks",
    name: "Release hooks",
    description:
      "Open Check → Hook sources to compare worker defaults with the mandatory release policy. Play to try the human gate.",
    stages: 3,
    text: hooks,
    files: [],
  },
  {
    id: "shared-stage",
    name: "Shared engineering stage",
    description:
      "Play to Engineering, then choose Simulate return. Follow the imported workflow back to the local Verify stage.",
    stages: 3,
    text: stage,
    files: [],
  },
  {
    id: "shared-blueprint",
    name: "Shared blueprint",
    description:
      "Edit params, staffing or gateOverrides in YAML. Inspect the changes on the canvas. The imported stages live in Warp.",
    stages: 0,
    text: shared,
    files: [],
  },
  {
    id: "extend-release-notes",
    name: "Extend release notes",
    description:
      "See extends in action. Compare the shared reviewer and approval gate with your overrides, then play the expanded workflow.",
    stages: 0,
    text: extension,
    files: [],
  },
];
