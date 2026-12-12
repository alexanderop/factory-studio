# Factory Studio

[Open Factory Studio](https://alexanderop.github.io/factory-studio/) · No sign-in or installation required.

A local playground for [Open Factory Spec v0.1](https://github.com/warpdotdev/open-factory-spec/tree/a2e08ab586c0c962b19a74cec89781c8bd6f88fa). Built with strict TypeScript, Effect, Effect UI, CodeMirror and Vite.

Run `pnpm install` and `pnpm dev`. Use the URL printed by Vite. Effect UI is pinned to the preview package built from commit `7bff56b`.

## Learn the spec

Open **Spec** for a guided release notes workflow. Try requesting a revision and then approving a draft. The guide runs separately from your canvas and pauses automatic playback until you close it. Search the guide for a topic or YAML path, browse the field reference, or copy a complete example. **Official spec** opens the version used by Studio on GitHub.

## Design a factory with Claude Code or Codex

Choose **Agent prompt**, optionally describe the outcome you want, then choose **Copy prompt**. Paste it into your local coding agent. Leave the idea blank to start with an interview. Studio includes the complete [Open Factory Spec 0.1](src/spec/SPEC.md) and a working example. It leaves out your current editor contents.

The prompt asks the agent to clarify the workflow, create a playable `factory.yaml` and check its routes. When network access allows, the agent can use a temporary clone of the pinned spec for schema validation. With Node.js it can generate a link to the public Studio site directly from the file. Anyone with the link can read the YAML. If a link is unavailable, paste the returned YAML into the editor.

## Try a factory

- Select all in the YAML editor and paste a complete `factory.yaml`. Choose a validation message to jump to the line. During an invalid edit the last working diagram remains visible.
- Start typing a field or press **Ctrl+Space** (or the wand beside **factory.yaml**) for suggestions. Choose with **↑** and **↓**, accept with **Enter** or **Tab**, and dismiss with **Esc**. Transition targets come from the current workflow. In an empty editor, type `factory` for a starter, then try `blueprint` at the root. **Tab** moves through snippet fields.
- Hover over a key or value in the YAML, tap it on a touchscreen or press **F1** at the cursor. The help card shows the field path, expected type and rules for this location. Press **Esc** to dismiss it.
- Stage names and their transition targets share an amber highlight. Choose **Go to line** on a target or press **F12** to jump to the stage in the same scope. Pink marks route conditions and gate names. Unknown fields have a red underline.
- For large workflows with separate branches, click a column heading to focus that branch. Use the arrows to switch branches or click the heading again to see all of them. Hover over a route badge to read its condition and highlight its destination. Click the badge to insert a stage on that route.
- Click a stage to edit its worker, prompt, transitions or gates. Click Start to edit entry transitions. Hover over a connection and click + to insert a stage, or choose **Add stage** and select a transition. A nested stage has an **Open nested workflow** action.
- Select the icon beside a stage name to pick an illustration. Use the arrow keys to browse and Enter to choose. Your selection travels with the YAML as `x-studio-icon`. Choose **Auto** to remove the override and infer the icon from the stage ID.
- Drag a stage to change its position. Layout offsets travel with the YAML in `x-studio-offset`. Reset layout clears these fields in the current scope. Drag empty space to pan and pinch or use the controls to zoom.
- Play the sample, take the quick-fix path, respond at Review and choose Changes requested to see work return to Implement. Playback waits for you to interpret natural-language conditions and responses. It simulates orchestration locally. It never calls agents, opens referenced files or executes prompts.
- The project menu offers a blank document and two examples. The browser keeps one current draft in local storage. Export a copy before switching projects. Undo and redo are available during this session.

## Share a factory

Choose **Share → Copy link** to send an editable snapshot. Studio compresses the current YAML in the browser and puts it in the URL fragment. Anyone with the link can read the entire file, including comments and extension fields. Remove sensitive values before sharing. Referenced files and simulation history stay out of the snapshot.

Opening a link leaves your saved draft untouched. Use **My draft** to open it in a separate tab. Edits to a snapshot last until reload. Choose **Share** again to send a revised copy, or **Export** to keep a file.

Studio limits links to 64 KiB of fragment data and 256 KiB of uncompressed YAML. Some messaging apps cut off long URLs. If a link is too large, share the exported YAML instead.

## Explore example factories

Choose **Examples → Sketchcast** to open an 18-stage Open Factory Spec 0.1 workflow. Try the small feature route at Intake to skip Plan, then choose **bigger** at Build to return to planning. The [bundled YAML](src/examples/sketchcast.yaml) includes the three playbooks, comments and project extensions. Studio simulates the transitions without executing the Sketchcast runner or loading its external prompt files.

The gallery also includes all 22 factories in the [Warp examples snapshot](https://github.com/warpdotdev/warp-factory-examples/tree/3d3bc5df1fe23192b90e1429a8bc4e91252711d4/examples). Pick **Blueprints** for 13 playable workflows or **Dynamic** for 10 factories that let workers decide the steps. Hover over a stage in a busy graph to isolate its outgoing routes. For a first run, try **Human gate**.

The editor loads the original `factory.yaml` as an editable copy. **Files** lets you read the bundled worker, automation, runner, scorer, skill and webhook definitions. They remain read-only. Follow **Full example** for the complete upstream directory, including setup instructions and scripts. Export saves the root YAML only.

Warp uses `v1alpha1`. Its compatibility profile checks shared factory and graph rules plus the Warp fields used in these examples. It does not certify full compatibility with Warp's runtime. Open Factory Spec `0.1` validation remains separate.

The examples retain their [upstream MIT license](public/warp-examples-LICENSE.txt). To refresh the snapshot, run `node scripts/import-warp.mjs /path/to/warp-factory-examples` against a clean checkout, then review the changes, example names, version and tests.

## Scope

Validation uses the upstream `factory.schema.json` and `common.schema.json` in `src/spec` under Warp’s MIT license. It also checks duplicate keys, repository forge requirements, stage uniqueness, scope containment, sibling targets and reachability. Verifying worker roles and the existence of referenced workers, runners and prompt files requires the rest of the factory repository. Only the root YAML document is validated.

Canvas edits serialize the YAML document, so whitespace and quoting may change. The simulator follows the root entry point. Disconnected stages can be drawn but require an external trigger or a new connection to be reached.

## Verification

Run `pnpm check` for lint, unit tests, strict type checking and the production build. With Chrome installed, run `pnpm test:e2e` to exercise the editor, simulation, export and mobile layout. Playwright starts Vite on port 5183 or reuses the project server there.

## Deployment

Pushes to `main` run the checks and publish the static build to GitHub Pages. The relative asset paths keep the app usable under a project subdirectory. To test the production build locally, run `pnpm build` followed by `TEST_BUILD=1 pnpm test:e2e`.
