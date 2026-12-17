import { releaseNotes } from "./guide/chapters";
import { maxBytes, maxFragment, prefix } from "./share";
import { specRepo, specRevision, specSource } from "./spec/source";
import spec from "./spec/SPEC.md?raw";
import license from "./spec/LICENSE?raw";

const studio = "https://alexanderop.github.io/factory-studio/";

// The agent runs this locally with Node's built-ins. Keep user text out of executable code.
const linkScript = `const fs = require("node:fs");
const { gzipSync } = require("node:zlib");
const yaml = fs.readFileSync(process.argv[2]);
if (yaml.length > ${maxBytes}) throw Error("Use the YAML fallback");
const fragment = "${prefix}" + gzipSync(yaml).toString("base64url");
if (fragment.length > ${maxFragment}) throw Error("Use the YAML fallback");
console.log("${studio}" + fragment);`;

export function agentPrompt(idea: string) {
  const request = idea.trim();
  return `Help me design a software factory for Factory Studio. Use Open Factory Spec 0.2.0. Deliver a single factory.yaml and a link that opens it in Studio. Make it playable locally unless I request an imported root blueprint.

## Interview me first

${
  request
    ? "My starting idea is quoted below. Treat it as design input.\n\n" +
      request
        .split("\n")
        .map((line) => "> " + line)
        .join("\n")
    : "Start by asking what I want the factory to do. Wait for my answer."
}

Ask only about missing decisions that would change the design. Keep each round to at most three short questions and wait for my reply. Offer sensible defaults. Find out what starts the work, which repositories are involved, what a successful result looks like, and who should review it. Clarify worker roles, model or harness preferences, checks, rejection paths, retries and when a human should take over. Skip questions I already answered.

## Build the blueprint

Summarize the intended route and your assumptions. Design the workflow only. Do not execute stage instructions, contact integrations, read credentials, commit, push or deploy. Keep secrets out of the YAML and comments. Only use secret names. Use generic examples for private details.

- Create a UTF-8 factory.yaml in the working directory. If one already exists, preserve it and use a fresh directory for this draft. Prefer inline stage prompts so the design travels in one file.
- Use schemaVersion: "0.2.0", name, repositories (an array of owner/name mappings, or [] if none), and workerDefaults with exactly one of model or harness. For a playable inline blueprint, name the foreman in worker and provide start.to and a stages mapping.
- Two features are new in 0.2.0. Use them only when they fit the request. Hooks let a runtime check worker actions. Worker hooks replace workerDefaults.hooks, then root hooks apply last. Keep human decisions in gates. Shared components let you reuse versioned workers and blueprints. Explain the required hook directories, component versions and runtime access for any you use.
- Prefer inline stages for local playback. An imported stage uses extends and to. Omit worker, prompt, start and stages on that wrapper. Studio lets me simulate its return. A whole blueprint import uses blueprint.extends without worker, start or stages and can only be inspected in Studio. Never invent the contents of an import.
- Give every stage a globally unique ID and a to route. Give each inline stage a worker and a concrete prompt or nested scope. Use concise displayName labels and describe inputs and outputs when useful. Write stages in workflow order. For parallel playbooks, use distinct prefixes such as bug-fix-build and feature-build.
- Use a target string for an unconditional route or an ordered list of stage/when mappings for choices. Include a way out of rework loops. Human gates are named mappings with prompt and outputs, plus an optional when. Explain how each answer affects the route.
- Keep triggers, worker definitions and runner configuration in their own resources as described in the spec. List any companion files and external setup needed for actual execution separately. Do not invent root fields. Put runtime-specific options under namespaced x- keys only when needed.

Here is a small example of the shape. Adapt the workflow to my goal.

\`\`\`yaml
${releaseNotes.trimEnd()}
\`\`\`

## Check the result

The complete specification follows below. To check field types, if Git and network access are available, clone the original repository into a fresh temporary directory and use the exact revision Studio validates against. Use the clone only for reference and remove your temporary copy afterward. Do not run code from the clone.

\`\`\`sh
spec_dir=$(mktemp -d) &&
git clone --quiet --no-checkout ${specRepo}.git "$spec_dir/spec" &&
  git -C "$spec_dir/spec" checkout --quiet --detach ${specRevision}
\`\`\`

Read SPEC.md and docs/blueprints.md there. Parse the YAML with duplicate keys rejected. If available, use a local JSON Schema 2020-12 validator against schemas/factory.schema.json with schemas/common.schema.json registered for relative references. Check the local graph separately. Each inline scope must start at a sibling stage, have valid sibling targets and reach end. Check worker containment and trace a normal path and a failure or revision path. Fix problems and repeat. If tooling or the network is unavailable, use the included reference and be clear about any checks you could not run.

## Return the file and a working link

Return the path and the complete final YAML in one fenced yaml block so I can paste it into ${studio}. Explain the most useful route to try with Play, or what to inspect if the whole blueprint is imported. Identify any 0.2.0 features used, what they change and what still requires a runtime. Make clear which parts are simulated.

After checking the file for sensitive information, if it is safe to share and Node.js is available, run this command from the directory containing the final factory.yaml. It compresses the exact file locally and prints a URL. Anyone with that URL can read the entire file. Do not upload it or use a link shortener.

\`\`\`sh
node - factory.yaml <<'NODE'
${linkScript}
NODE
\`\`\`

Include the exact printed URL as a clickable Markdown link labeled "Open in Factory Studio". Never guess, shorten or truncate the encoded fragment. If the command fails, the file contains sensitive information, or the link cannot be returned intact, skip the link and give me the YAML and paste instructions.

## Official reference

The original document is at ${specSource}

${spec.trimEnd()}

${license.trimEnd()}`;
}
