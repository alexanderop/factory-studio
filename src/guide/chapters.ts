import hooksExample from "../examples/release-hooks.yaml?raw";
import sharedExample from "../examples/shared-stage.yaml?raw";
import type { Art } from "../art";
import type { Icon } from "../icons";
import { nested } from "../examples";

const manifest = `schemaVersion: "0.2.0"
name: Release notes
repositories:
  - owner: acme
    name: website
workerDefaults:
  model: claude-sonnet-4-5`;
const start = `blueprint:
  worker: foreman
  start:
    to: draft`;
const draft = `    draft:
      worker: writer
      prompt: Summarize the merged changes.
      outputs: A draft of the release notes.
      to: review`;
const gate = `    review:
      worker: foreman
      prompt: Check the notes against the changes.
      gates:
        signoff:
          prompt: Can we publish these notes?
          outputs: Approve or revise.`;
const routes = `      to:
        - stage: end
          when: The reviewer approves.
        - stage: draft
          when: The reviewer requests revisions.`;
export const releaseNotes = [manifest, start, "  stages:", draft, gate, routes].join("\n") + "\n";

type Step = {
  label: string;
  picture: Art;
  title: string;
  body: string;
  excerpt: string;
  action: string;
};
export const steps: Step[] = [
  {
    label: "Start",
    picture: "inbox",
    title: "A task arrives",
    body: "Suppose you need release notes. The foreman coordinates the workflow. It reads `start.to` to find the first stage, called `draft`.",
    excerpt: start,
    action: "Start drafting",
  },
  {
    label: "Draft",
    picture: "write",
    title: "The writer drafts the notes",
    body: "The foreman sends the task to the `writer` worker. The prompt describes the work, and `outputs` describes what to return. The next stop is `review`.",
    excerpt: draft,
    action: "Send to review",
  },
  {
    label: "Review",
    picture: "shield",
    title: "Can we publish these notes?",
    body: "The `signoff` gate waits for a human decision. Request a revision to send the notes back to the writer, or approve them to finish.",
    excerpt: gate,
    action: "Approve",
  },
  {
    label: "End",
    picture: "check",
    title: "The workflow is complete",
    body: "Your approval matches the first condition, so the foreman follows the route to `end`. The output is a reviewed draft. Publishing it would require a separate step.",
    excerpt: routes,
    action: "Start over",
  },
];

type Chapter = {
  group?: string;
  label: string;
  icon: Icon;
  title: string;
  intro: string;
  sections?: [string, string][];
  sample?: string;
};
const whatsNew: Chapter = {
  group: "Open Factory Spec 0.2.0",
  label: "What’s new",
  icon: "Flag",
  title: "What’s new in 0.2.0",
  intro:
    "You can now check individual worker actions with hooks and reuse versioned workers or entire workflows. Both features are optional. Your existing 0.1 files still open unchanged.",
  sections: [
    [
      "When to upgrade from 0.1",
      "Upgrade only if you need the new features. Export a backup, change this line and check the YAML. The spec now uses semantic versioning. Include all three numbers and the quotes.",
    ],
    [
      "Check an action with hooks",
      "A gate can ask someone to approve a release. A hook can check a command before a worker runs it. Use `workerDefaults.hooks` for checks a worker can replace and root `hooks` for checks that always apply.",
    ],
    [
      "Reuse a shared component",
      "In 0.1 you defined each blueprint inline. Now `extends: warp/core@^1` can supply one stage’s workflow or the whole blueprint. You can also assign a shared worker to a single task. Here `^1` selects a compatible 1.x component. The file’s `schemaVersion` stays at 0.2.0.",
    ],
    [
      "What Studio can verify",
      "Studio checks the YAML and local routes. It never runs hook scripts or downloads shared components. Before a live run, confirm that your runtime supports the hook format and can access every import.",
    ],
  ],
};
export const chapters: Chapter[] = [
  {
    group: "Getting started",
    label: "Overview",
    icon: "BookOpen",
    title: "How a factory works",
    intro:
      "The Open Factory Spec defines how to describe a software workflow in files. Follow this example to see how two workers and a human reviewer prepare release notes.",
  },
  {
    label: "First factory",
    icon: "FileCode2",
    title: "Your first factory.yaml",
    intro:
      "A factory lives in a repository. Its root file brings together four required settings. A blueprint adds an explicit workflow when you need one.",
    sample: releaseNotes,
    sections: [
      [
        "Choose a version and a name",
        'Set `schemaVersion` to the quoted string `"0.2.0"` and give the factory a readable `name`. Each YAML file contains one mapping with unique keys.',
      ],
      [
        "Define the workspace",
        "List each repository by `owner` and `name`. Use `repositories: []` if there is no code to check out. Set `workerDefaults` to choose a model or a harness.",
      ],
      [
        "Try the complete example",
        "Copy the YAML below and paste it into the editor. Press Play, respond at the gate and choose the matching route. Undo restores your previous draft. Studio simulates the workflow locally without running the prompts.",
      ],
    ],
  },
  {
    group: "Core concepts",
    label: "Workers & defaults",
    icon: "Bot",
    title: "Who does the work?",
    intro:
      "A worker is an agent with a set of instructions. After resolving shared components, every factory needs at least one worker. Exactly one must be the foreman who coordinates the work.",
    sections: [
      [
        "Define a worker",
        "The directory gives the worker its ID. For example, `workers/writer/worker.md` defines `writer`. Put YAML settings between two `---` lines, followed by the worker’s instructions in Markdown. Set `workerRole: foreman` on the coordinator.",
      ],
      [
        "Choose an execution model",
        "Set exactly one of `workerDefaults.model` or `workerDefaults.harness`. A model uses the runtime’s default agent software. An explicit harness needs both a `type` and a `model`. It can also specify reasoning effort and authentication.",
      ],
      [
        "Inherit or override",
        "The factory supplies defaults, workers can override them, and worker-targeted automations can override again. Omitted values inherit. Lists of secrets and maps of MCP servers replace their inherited values in full. An empty list or map clears them.",
      ],
      [
        "Delegate work",
        "With a blueprint, the graph controls delegation. Without one, `spawnableBy` lists which workers can launch a worker. Omitting it allows only the foreman. An empty list prevents sibling launches.",
      ],
      [
        "Share skills",
        "Store shared skills under `skills/`. If a worker has a skill of the same name under its own `skills/` directory, that version takes precedence.",
      ],
    ],
  },
  {
    label: "Blueprints & stages",
    icon: "Workflow",
    title: "Map out a workflow",
    intro:
      "A blueprint is a graph of stages. Write the worker, entry point and stages inline or import them together with `extends` in 0.2.0. The root worker must be the foreman.",
    sections: [
      [
        "Start with an entry point",
        "Set `start.to` to a stage in this scope. It cannot point to `end`. A stage ID must be unique across the entire blueprint. Avoid slashes and the reserved IDs `start`, `end` and `foreman`.",
      ],
      [
        "Describe a task",
        "A leaf stage needs a `worker`, a `prompt` and a destination in `to`. Write instructions inline or reference a file inside the factory with `prompt: { file: stages/draft.md }`. Use `inputs` and `outputs` to describe the handoff.",
      ],
      [
        "Follow the worker",
        "When the stage uses the scope’s own worker, the task runs in the same session. A different worker receives a child run. Hover over a stage on the canvas or focus it with the keyboard to see every possible next step. Route numbers follow the YAML order. Choose a destination to trace the path.",
      ],
      [
        "Keep an exit reachable",
        "Each scope needs a path from start to end. Stages outside that path are allowed. An automation or benchmark can target one directly.",
      ],
    ],
  },
  {
    label: "Routes & gates",
    icon: "GitBranch",
    title: "Decisions, loops and human review",
    intro:
      "A route chooses what happens next. A gate pauses the work until a person responds. Combine the two to handle revisions.",
    sections: [
      [
        "Route by condition",
        "Use `to: review` for one destination. To branch, list pairs of `stage` and `when`. The scope worker evaluates those conditions in order and chooses one route. Several arrows show alternatives. Each destination is a sibling stage or `end`.",
      ],
      [
        "Ask for a decision",
        "Inside `gates`, give each gate a name. The `prompt` asks the reviewer a question. The `outputs` field describes acceptable answers. A gate’s optional `when` controls whether to ask the question at all.",
      ],
      [
        "Loop back for another pass",
        "In the release notes example, a revision sends work back to `draft`. Approval leads to `end`. Studio lets you interpret the natural-language conditions and choose a route yourself.",
      ],
    ],
  },
  {
    label: "Nested workflows",
    icon: "Layers",
    title: "Put a workflow inside a stage",
    intro:
      "A nested stage gives a group of tasks its own coordinator and entry point. The outer workflow treats the whole group as one stage.",
    sections: [
      [
        "Explore a nested diagram",
        "Choose Engineering review in the project menu. The curved path from Start goes through Research. The blue shortcut skips straight to Work. Hover over Checks inside Work to see how a failed test returns to Build. Click the inner diagram to inspect its routes, then choose Root to return.",
      ],
      [
        "Create a child scope",
        "Replace the stage’s `prompt` with both `start` and `stages`. The stage still needs its own `worker` and `to`. A worker cannot contain itself through nested scopes, and the root foreman cannot run inside a child scope.",
      ],
      [
        "Return to the parent",
        "In this example, `verify` contains `test` and `audit`. When audit reaches `end`, control returns to verify. Its outer route continues to `release`. A child cannot jump straight to release.",
      ],
    ],
    sample: nested,
  },
  {
    label: "Repositories & tools",
    icon: "Folder",
    title: "Define the working environment",
    intro:
      "The root file describes the repositories, external tools and access available to workers. The runtime supplies the actual credentials.",
    sections: [
      [
        "Repositories and forges",
        "List hosting platforms in `codeForges`. If you list several, every repository must specify `codeForge`. A repository with `deferred: true` waits until requested at launch or listed in `requiredRepos`. Automation requirements add to the worker’s requirements.",
      ],
      [
        "Secrets and tools",
        "Put secret names only in `secrets`. For a local MCP server, specify `command` with optional `args` and `env`. For a remote server, use an HTTP or HTTPS `url` with optional `headers`.",
      ],
      [
        "Network and identity",
        "Use `networkPolicy` to specify allowed or denied hosts. An empty object blocks non-platform outbound traffic. Omit the field or use `null` to inherit. The `cloudProviders` section holds AWS or Google Cloud identity settings.",
      ],
      [
        "Runners",
        "A runner defines where a worker executes. A reference such as `runner: linux-small` needs a matching `runners/linux-small.yaml`. Linux is the default OS and requires a Docker image. Runners can also specify setup commands, compute resources and capabilities.",
      ],
    ],
  },
  {
    label: "Automations",
    icon: "Zap",
    title: "Start work from an event",
    intro:
      "An automation connects a trigger to a worker or blueprint stage. A webhook can supply an inbound event from another service.",
    sections: [
      [
        "Explore trigger points",
        "Open Feature delivery and select Microsoft Teams or Linear above Start to read the demo automation. In Warp default blueprint, GitHub badges on Implement and Review show events that enter those stages directly. Select a badge to see its filters. Studio shows bundled files and never connects to these services.",
      ],
      [
        "Define a trigger",
        "Put at least one trigger in the frontmatter of `automations/<name>/automation.md`. Its Markdown body supplies the run prompt. All specified filter conditions must match. A scheduled trigger uses `schedule.cron` in UTC.",
      ],
      [
        "Pick one target",
        "Target a `worker` or a `stage`. With neither specified, the foreman receives the task. A stage target requires an existing blueprint stage and uses its execution settings without per-run overrides.",
      ],
      [
        "Receive webhooks",
        "Define custom sources in `webhooks/<name>.yaml`. Provide a runtime-managed `secretName`. Authentication can use a token, a URL token or a signature. Signature mode also requires a `signatureScheme`.",
      ],
    ],
  },
  {
    label: "Quality & benchmarks",
    icon: "CircleCheck",
    title: "Evaluate the results",
    intro:
      "A scorer judges completed work against a rubric. A benchmark runs a defined set of tasks so you can compare configurations.",
    sections: [
      [
        "Write a scorer",
        "Use `scorers/<slug>/scorer.md`. Choose workers, stages or the entire task with `scopeMode: task`. Write the rubric in the Markdown body. Define at least two labels with scores on both sides of the passing threshold.",
      ],
      [
        "Choose what to score",
        "Set `samplingRate` between 0 and 100. The default scores every run. A value of 0 disables automatic scoring. Scorers inherit their models from `scorerDefaults`, separate from worker defaults.",
      ],
      [
        "Repeat a benchmark",
        "A `benchmarks/<suite>/suite.yaml` targets one worker, stage or whole task. List each task file from `tasks/` exactly once by slug. Pin starting repositories to full commit SHAs and define named configurations to compare models or harnesses.",
      ],
    ],
  },
  whatsNew,
  {
    label: "Hooks",
    icon: "LockKeyhole",
    title: "Which hooks apply to a worker?",
    intro:
      "New in 0.2.0, a hook source points to a directory of checks. In Release hooks, open Check and expand Hook sources. The storefront supplies project checks and the runner supplies a release policy. Play takes you to a separate human approval gate.",
    sections: [
      [
        "Read the lists in order",
        "A worker inherits `workerDefaults.hooks` unless its `worker.md` declares a replacement list. Setting `hooks: []` there clears the defaults. The runtime always appends root `hooks` last, even for that worker.",
      ],
      [
        "Find the hook directory",
        "Set `format` to a profile the runtime supports. For example, `cursor` expects a directory containing `hooks.json`. Use an absolute runner path or a path relative to an attached `repository` without `..`. Only repository sources can use `allowDeferred: true` to wait for checkout.",
      ],
      [
        "Try an error case",
        "Change the repository name in the first hook to an unattached project. Studio flags the mismatch. It never runs hook scripts or checks their availability.",
      ],
      [
        "Handle failures",
        "Unsupported hooks block the run even with `strict: false`. With `strict: true`, a load failure stops the run before the worker can use the source, and a hook error denies the action.",
      ],
      [
        "What if nobody can approve?",
        "An unanswered request always denies the action. The default `onAsk: deny` lets the run continue. The release policy uses `onAsk: fail_run` to end it as failed.",
      ],
    ],
    sample: hooksExample,
  },
  {
    label: "Shared components",
    icon: "Layers",
    title: "Reuse a blueprint or worker",
    intro:
      "In 0.2.0, several factories can use the same hosted workflow. Warp is the first supported source. In `warp/core@^1`, `^1` accepts compatible 1.x releases. Use `@1.0.0` to pin a release or `@latest` for the latest stable version.",
    sections: [
      [
        "Try extends with release notes",
        "In Examples, open Extend release notes. The shared blueprint supplies Draft, Review and the revision loop. Your factory changes who reviews the notes and what the signoff gate asks. Choose Open playable copy, then Play. Request revisions to follow the original route back to Draft. Undo restores the import. This demo uses a bundled blueprint.",
      ],
      [
        "Import one stage",
        "Give the wrapper an `extends` reference and a `to` route. Omit `worker`, `prompt`, `start` and `stages`. In Shared engineering stage, choose Simulate return at Engineering. When the imported workflow reaches `end`, the wrapper’s `to: verify` sends work back to the local Verify stage.",
      ],
      [
        "Import the whole graph",
        "With `blueprint.extends`, omit the root `worker`, `start` and `stages`. Open Shared blueprint in Examples to inspect the import. Play and Add stage are unavailable because the graph lives in the shared component.",
      ],
      [
        "Customize an import",
        "In Shared blueprint, `params` adds a keyboard check to the review prompt, `staffing` assigns that stage to a local reviewer and `gateOverrides` changes the signoff question. Set a gate to `null` to remove it. Only the runtime can verify the imported names and prompt parameters.",
      ],
      [
        "Choose workers",
        "Verify uses `worker: warp/core/task-worker@1.0.0` directly. Inside Engineering, `workers` replaces that worker throughout the import. Use an unversioned key and a local worker that extends the same component at a compatible version.",
      ],
      [
        "Extend a worker locally",
        "In `worker.md`, set `extends` to the shared worker reference. Use `params` to fill declared prompt slots. The Markdown body supplies `additional_instructions` when available. Warp’s shared hooks do not carry over. Your factory’s hooks and permissions still apply.",
      ],
    ],
    sample: sharedExample,
  },
  {
    group: "Reference",
    label: "Files & versions",
    icon: "FilePlus2",
    title: "What belongs in the repository?",
    intro:
      "The Open Factory Spec defines a directory of resources. Factory Studio edits the root factory.yaml and shows related files from the bundled examples.",
    sections: [
      [
        "YAML and Markdown",
        "Keep one `factory.yaml` at the root. Runners, webhooks and benchmark definitions also use YAML. Worker, automation and scorer files start with YAML frontmatter followed by Markdown.",
      ],
      [
        "What Studio checks",
        "Studio checks the root schema, stage names, routes and reachability. Only the runtime can resolve shared components. Studio cannot verify separate worker, runner or prompt files from a pasted root file. In a Warp example, choose Files to read the bundled resources.",
      ],
      [
        "Open Factory Spec and Warp",
        'Use `schemaVersion: "0.2.0"` for new factories. Studio also reads `"0.1"` using its original schema. Change the version before adding hooks or shared imports. The bundled Warp examples use `v1alpha1`. Studio supports their shared graph rules and selected extra fields such as `alias` and `workerHost`. This compatibility check covers only the example profile.',
      ],
      [
        "Extensions",
        "Where the schema permits extensions, use an `x-` prefix. Studio stores stage artwork in `x-studio-icon` and layout changes in `x-studio-offset`. Other tools can define their own extensions.",
      ],
    ],
  },
  {
    label: "Field reference",
    icon: "ListRestart",
    title: "factory.yaml fields",
    intro:
      "Search by field name or path. Angle brackets stand for a name you choose. Square brackets mark an item in a list. Nested workflows repeat the same stage fields.",
  },
];

export const whatsNewPage = chapters.indexOf(whatsNew);
