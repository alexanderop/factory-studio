# Factory Studio

[Open Factory Studio](https://alexanderop.github.io/factory-studio/) · No sign-in or installation required.

A local playground for [Open Factory Spec v0.2.0](https://github.com/warpdotdev/open-factory-spec/tree/b1eb020dfc8de1c475c6bfdc8d2a9b6274370785) with support for [v0.1](https://github.com/warpdotdev/open-factory-spec/tree/a2e08ab586c0c962b19a74cec89781c8bd6f88fa). Built with strict TypeScript, Effect, Effect UI, CodeMirror and Vite.

Run `pnpm install` and `pnpm dev`. Use the URL printed by Vite. Effect UI is pinned to the preview package built from commit `7bff56b`.

## What’s new in Open Factory Spec 0.2.0

Open **Spec → What’s new** for the [changes since 0.1](https://github.com/warpdotdev/open-factory-spec/compare/a2e08ab586c0c962b19a74cec89781c8bd6f88fa...b1eb020dfc8de1c475c6bfdc8d2a9b6274370785) and four editable examples. Both new features are optional.

**Hooks check worker actions.** A human gate can ask whether to publish a release. A hook can check a command before a worker runs it. Declare each hook directory and format in `factory.yaml`. Workers inherit `workerDefaults.hooks` unless their `worker.md` supplies a replacement list. An empty list clears those defaults. Root `hooks` always apply last. The runtime defines the available events and must support the declared format.

**Shared components reuse work across factories.** You can now reuse a versioned Warp worker or blueprint. A stage can set `worker: warp/core/task-worker@1.0.0` to run one task, or `extends: warp/core@^1` with `to: verify` to run a shared workflow and resume at Verify. Set `blueprint.extends` to import the whole graph. The component version is independent of the file format. Use `params` for prompt inputs, `staffing` for one assignment, `workers` for replacements throughout the import and `gateOverrides` for approval changes.

### Should I change my 0.1 file?

Keep `"0.1"` if you want to keep using its original rules. Studio still validates it separately. New files use semantic versioning starting at `"0.2.0"`. To try the new features, export a backup, change this line and check the existing workflow before adding hooks or imports.

```diff
-schemaVersion: "0.1"
+schemaVersion: "0.2.0"
```

An inline blueprint can stay inline. Studio checks the new declarations, hook paths, attached repositories and local routes. It cannot run hooks, fetch components or verify their prompt parameters. Confirm runtime support and access before a live run. Warp’s `v1alpha1` examples use a separate compatibility profile.

## Learn the spec

Open **Spec → Overview** for a guided release notes workflow. Try requesting a revision and then approving a draft. The guide runs separately from your canvas and pauses automatic playback until you close it. Search the guide for a topic or YAML path, browse the field reference, or copy a complete example. **Official spec** opens the version used by Studio on GitHub.

## Design a factory with Claude Code or Codex

Choose **Agent prompt**, optionally describe the outcome you want, then choose **Copy prompt**. Paste it into your local coding agent. Leave the idea blank to start with an interview. Studio includes the complete [Open Factory Spec 0.2.0](src/spec/SPEC.md) and a working example. It leaves out your current editor contents.

The prompt asks the agent to clarify the workflow, create a playable `factory.yaml` and check its routes. When network access allows, the agent can use a temporary clone of the pinned spec for schema validation. With Node.js it can generate a link to the public Studio site directly from the file. Anyone with the link can read the YAML. If a link is unavailable, paste the returned YAML into the editor.

## Try a factory

Use the two buttons at the top left of the workspace to switch between the full diagram (pointer) and the YAML editor (code brackets). Both views share your draft and undo history. Choose a validation issue to open its line in the editor.

- Select all in the YAML editor and paste a complete `factory.yaml`. Choose a validation message to jump to the line. During an invalid edit the last working diagram remains visible.
- Start typing a field or press **Ctrl+Space** (or the wand beside **factory.yaml**) for suggestions. Choose with **↑** and **↓**, accept with **Enter** or **Tab**, and dismiss with **Esc**. Transition targets come from the current workflow. In an empty editor, type `factory` for a starter, then try `blueprint` at the root. **Tab** moves through snippet fields.
- Hover over a key or value in the YAML, tap it on a touchscreen or press **F1** at the cursor. The help card shows the field path, expected type and rules for this location. Press **Esc** to dismiss it.
- Stage names and their transition targets share an amber highlight. Choose **Go to line** on a target or press **F12** to jump to the stage in the same scope. Pink marks route conditions and gate names. Unknown fields have a red underline.
- In **Feature delivery**, Microsoft Teams and Linear demo events feed Start. Select a logo to inspect its read-only `automation.md`. In **Examples → Warp default blueprint**, some GitHub events enter Implement or Review directly. Select their badges to read the matching filters. The examples use local companion files associated with the factory name and version. Export and shared links contain only the root YAML. Studio never subscribes to external events.
- Hover over a stage or focus it with the keyboard to see every direct destination. Numbers match the conditions in YAML order, including shortcuts, retries, and exits. Choose a destination to follow it across branches. Press **→** to focus the list and **Esc** to dismiss it. On a touchscreen, choose **Explore routes** in the bottom toolbar and tap a stage. Switch back to **Select** to edit.
- For large workflows with separate branches, click a column heading to focus that branch. Use the arrows to switch branches or click the heading again to see all of them. Hover over a route badge to read its condition and highlight its destination. Click the badge to insert a stage on that route.
- Choose **Engineering review** from the project menu to try nested stages. Follow the blue shortcut from Start to Work or take the curved path through Research. Amber arrows lead back for another pass. Hover a connection to see both endpoints.
- Small nested workflows appear inside their parent stage. Hover a child to trace its exits. Click the diagram to open that workflow or the parent heading to edit the outer stage. **Root** returns to the main diagram. Larger workflows show a child count and open through the inspector.
- Click a stage to edit its worker, prompt, transitions or gates. Expand a long prompt with the corner button. Choose **Always** for one unconditional route. The other **When** options insert natural-language conditions. Pick **Custom condition** to write your own. For multiple routes, supply a condition for each and use the arrows to change the order. Expand a gate to edit the review question. Save with **⌘+Enter** or **Ctrl+Enter**. Click Start to edit entry transitions. Hover over a connection and click + to insert a stage, or choose **Add stage** and select a transition. A nested stage has an **Open nested workflow** action.
- Select the icon beside a stage name to pick an illustration. Use the arrow keys to browse and Enter to choose. Your selection travels with the YAML as `x-studio-icon`. Choose **Auto** to remove the override and infer the icon from the stage ID.
- Drag a stage to change its position. Layout offsets travel with the YAML in `x-studio-offset`. Reset layout clears these fields in the current scope. Drag empty space to pan and pinch or use the controls to zoom.
- Play the sample, take the quick-fix path, respond at Review and choose Changes requested to see work return to Implement. Playback waits for you to interpret natural-language conditions and responses. It simulates orchestration locally. It never calls agents, opens referenced files or executes prompts.
- The project menu offers a blank document and four starters. The browser keeps one current draft in local storage. Export a copy before switching projects. Undo and redo are available during this session.

## Share a factory

Choose **Share → Copy link** to send an editable snapshot. Studio compresses the current YAML in the browser and puts it in the URL fragment. Anyone with the link can read the entire file, including comments and extension fields. Remove sensitive values before sharing. Referenced files and simulation history stay out of the snapshot.

Opening a link leaves your saved draft untouched. Use **My draft** to open it in a separate tab. Edits to a snapshot last until reload. Choose **Share** again to send a revised copy, or **Export** to keep a file.

Studio limits links to 64 KiB of fragment data and 256 KiB of uncompressed YAML. Some messaging apps cut off long URLs. If a link is too large, share the exported YAML instead.

## Explore example factories

Open an example from **Spec → What’s new** or search **Examples** for `0.2.0`. This replaces the draft and stops playback. **Undo** restores the previous YAML.

- [Extend release notes](src/examples/extend-release-notes.yaml) shows how `extends` works with a bundled copy of the guide’s Release notes blueprint. Expand **View shared blueprint** to see the original. Try changing `staffing.review` or `gateOverrides.review.signoff.prompt`. **Open playable copy** turns the result into inline YAML. Press **Play** and request a revision to follow the inherited route back to Draft. **Undo** restores your import. The demo reference is illustrative. A live run requires an available component and a worker definition for `docs-editor`.
- [Release hooks](src/examples/release-hooks.yaml) shows both default and mandatory hook sources. Click **Check** and expand **Hook sources** to see their order. Run the simulation to approve or hold the release. The approval gate is separate from the hook policy.
- [Shared engineering stage](src/examples/shared-stage.yaml) imports a workflow between two local stages. Choose **Simulate return** at Engineering to see where work resumes. The named local replacement worker would need its own `worker.md` extending the shared worker.
- [Shared blueprint](src/examples/shared-blueprint.yaml) imports the whole graph. Edit its parameters, staffing and gate overrides in YAML and inspect the resulting declaration on the canvas. The stage and parameter names are illustrative. A runtime with access to the component must verify them.

Choose **Examples → Sketchcast** to open an 18-stage Open Factory Spec 0.1 workflow. Try the small feature route at Intake to skip Plan, then choose **bigger** at Build to return to planning. The [bundled YAML](src/examples/sketchcast.yaml) includes the three playbooks, comments and project extensions. Studio simulates the transitions without executing the Sketchcast runner or loading its external prompt files.

The gallery also includes all 22 factories in the [Warp examples snapshot](https://github.com/warpdotdev/warp-factory-examples/tree/3d3bc5df1fe23192b90e1429a8bc4e91252711d4/examples). Pick **Blueprints** for inline and imported workflows or **Dynamic** for factories that let workers decide the steps. For a first run, try **Human gate**.

The editor loads the original `factory.yaml` as an editable copy. **Files** lets you read the bundled worker, automation, runner, scorer, skill and webhook definitions. They remain read-only. Follow **Full example** for the complete upstream directory, including setup instructions and scripts. Export saves the root YAML only.

Warp uses `v1alpha1`. Its compatibility profile checks shared factory and graph rules plus the Warp fields used in these examples. It does not certify full compatibility with Warp's runtime. Studio validates Open Factory Spec files separately using the declared version.

Provider logos come from [SVG Logos](https://github.com/gilbarbara/logos/tree/875d71c5a8e4aa90a33f8b3ea15b8945de9cc183/logos) and belong to their respective owners.

The examples retain their [upstream MIT license](public/warp-examples-LICENSE.txt). To refresh the snapshot, run `node scripts/import-warp.mjs /path/to/warp-factory-examples` against a clean checkout, then review the changes, example names, version and tests.

## Scope

Validation uses the upstream `factory.schema.json` and `common.schema.json` in `src/spec` under Warp’s MIT license. It also checks duplicate keys, repository forge requirements, stage uniqueness, scope containment, sibling targets and reachability. Verifying worker roles and the existence of referenced workers, runners and prompt files requires the rest of the factory repository. Only the root YAML document is validated.

Canvas edits serialize the YAML document, so whitespace and quoting may change. The simulator follows the root entry point. Disconnected stages can be drawn but require an external trigger or a new connection to be reached.

## Verification

Run `pnpm check` for lint, unit tests, strict type checking and the production build. With Chrome installed, run `pnpm test:e2e` to exercise the editor, simulation, export and mobile layout. Playwright starts Vite on port 5183 or reuses the project server there.

## Deployment

Pushes to `main` run the checks and publish the static build to GitHub Pages. The relative asset paths keep the app usable under a project subdirectory. To test the production build locally, run `pnpm build` followed by `TEST_BUILD=1 pnpm test:e2e`.
