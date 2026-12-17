// Import a clean, local checkout of warpdotdev/warp-factory-examples. Read data only.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

const root = process.argv[2];
if (!root) throw new Error("Pass the path to warp-factory-examples");
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
if (git("status", "--porcelain")) throw new Error("Import from a clean checkout");
const read = (file) => readFileSync(join(root, file), "utf8");
const revision = git("rev-parse", "HEAD");
const paths = git("ls-files", "examples").split("\n");
const roots = paths.filter((file) => /^examples\/[^/]+\/factory\.yaml$/.test(file));
const folders = [...read("README.md").matchAll(/^- \[`examples\/([\w-]+)`\]/gm)].map((m) => m[1]);
function countStages(scope) {
  return Object.values(scope?.stages ?? {}).reduce((sum, stage) => sum + 1 + countStages(stage), 0);
}
const contents = [];
const items = roots
  .map((file) => {
    const id = file.split("/")[1];
    const text = read(file);
    const factory = parse(text);
    if (factory.schemaVersion !== "v1alpha1") throw new Error("Review schema changes in " + file);
    const dir = "examples/" + id + "/";
    const files = paths
      .filter(
        (path) =>
          path.startsWith(dir) &&
          path !== file &&
          path !== dir + "README.md" &&
          /\.(md|yaml)$/.test(path),
      )
      .map((path) => {
        const name = path.slice(dir.length);
        const content = read(path);
        let detail = "";
        let automation;
        if (name.endsWith("/worker.md") || name.endsWith("/automation.md")) {
          const data = parse(content.split(/^---\s*$/m)[1]);
          if (data.triggers) {
            automation = {
              triggers: data.triggers.map(({ provider, event }) => ({ provider, event })),
              stage: data.stage,
              worker: data.worker ?? data.agent,
            };
          }
          detail =
            data.triggers?.map((t) => t.provider + " · " + t.event).join(", ") ??
            data.workerRole ??
            "";
        }
        return { name, detail, index: contents.push(content) - 1, automation };
      });
    return {
      id,
      name: factory.name,
      description:
        factory.description ??
        "Explore nested workflows for planning, governance, review and delivery.",
      stages: countStages(factory.blueprint),
      text,
      files,
    };
  })
  .sort((a, b) => folders.indexOf(a.id) - folders.indexOf(b.id));
writeFileSync("src/warp/companions.json", JSON.stringify(contents, null, 2) + "\n");
writeFileSync("src/warp/catalog.json", JSON.stringify({ revision, items }, null, 2) + "\n");
writeFileSync("public/warp-examples-LICENSE.txt", read("LICENSE"));
console.log("Imported", items.length, "factories at", revision);
