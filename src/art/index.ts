import { gradients } from "./drawing";
import { workflowArt } from "./workflow";
import { systemArt } from "./systems";

const illustrations = { ...workflowArt, ...systemArt };
export type Art = keyof typeof illustrations;
export function isArt(value: unknown): value is Art {
  return typeof value === "string" && Object.hasOwn(illustrations, value);
}
export const artKeys = Object.keys(illustrations).filter(isArt);
export const artName = (key: Art) =>
  key === "testTube"
    ? "Lab"
    : key === "qr"
      ? "QR code"
      : key === "yaml"
        ? "YAML"
        : key[0].toUpperCase() + key.slice(1);
export function installArtwork() {
  const symbols = artKeys
    .map(
      (key) =>
        `<symbol id="art-${key}" viewBox="0 0 64 64" stroke-linecap="round" stroke-linejoin="round">${illustrations[key]}</symbol>`,
    )
    .join("");
  const sprite = new DOMParser().parseFromString(
    `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" style="position:absolute"><defs>${gradients}</defs>${symbols}</svg>`,
    "image/svg+xml",
  );
  if (sprite.querySelector("parsererror")) throw new Error("Invalid illustration sheet");
  document.body.append(sprite.documentElement);
}
export function illustration(key: Art) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.classList.add("art", "art-" + key);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("viewBox", "0 0 64 64");
  const use = document.createElementNS(svg.namespaceURI, "use");
  use.setAttribute("href", "#art-" + key);
  svg.append(use);
  return svg;
}
export const exampleArt: Readonly<Record<string, Art>> = {
  "release-hooks": "checkpoint",
  "shared-stage": "layers",
  "shared-blueprint": "dossier",
  "extend-release-notes": "write",
  sketchcast: "clapperboard",
  "single-repo-quickstart": "repo",
  "warp-default-blueprint": "factory",
  "sdlc-issue-to-pr": "pull",
  "product-change-implementation": "plan",
  "slack-to-pr": "chat",
  "linear-to-pr": "signal",
  "jira-to-pr": "ticket",
  "github-assigned-issue": "inbox",
  "blueprint-linear": "handoff",
  "blueprint-revision-loop": "sync",
  "blueprint-human-gate": "gate",
  "poteto-factory": "poteto",
  "code-review-only": "shield",
  "ui-verification": "screen",
  "common-automations": "automation",
  "cve-remediation": "bug",
  "pqc-migration": "key",
  "monorepo-product": "stack",
  "related-services": "circuit",
  "multi-harness": "flow",
  "self-hosted-worker": "server",
  "github-skill": "puzzle",
};

const stages = new Map<string, Art>([
  ["triage", "inbox"],
  ["build", "terminal"],
  ["checks", "linter"],
  ["reproduce", "bug"],
  ["blocked", "gate"],
  ["plan", "plan"],
  ["implement", "terminal"],
  ["review", "shield"],
  ["ship", "rocket"],
  ["verify", "check"],
  ["test", "testTube"],
  ["audit", "assess"],
  ["release", "deploy"],
  ["research", "research"],
  ["work", "tools"],
  ["spec", "layers"],
  ["intake", "dossier"],
  ["mobile-build", "phone"],
  ["handoff", "handoff"],
  ["completion", "check"],
  ["extract", "extract"],
  ["draft", "draft"],
  ["check", "linter"],
  ["prepare", "prepare"],
  ["write", "write"],
  ["customer-bug", "bug"],
  ["backlog-icebox", "snow"],
  ["vp-reads-post", "book"],
  ["factory-yaml", "yaml"],
  ["enterprise", "enterprise"],
  ["spec-linter", "linter"],
  ["orchestrator", "flow"],
  ["meta-architect", "checkpoint"],
  ["whitespace-quota", "ruler"],
  ["rfc-writer", "draft"],
  ["prompt-refiner", "wand"],
  ["spec-reviewer", "shield"],
  ["governance-gate", "gate"],
  ["sub-factory", "chip"],
  ["meta-factory", "factory"],
  ["eval-harness", "gauge"],
  ["factory-dashboard", "report"],
  ["governance", "scale"],
  ["factory-sync", "sync"],
  ["qr-migration", "qr"],
  ["poteto", "poteto"],
  ["actual-product", "gift"],
  ["assess", "assess"],
  ["remediate", "correct"],
  ["inventory", "inventory"],
  ["demonstrate", "screen"],
  ["scope", "target"],
  ["correct", "correct"],
]);
// Match words, not substrings such as "ship" in "ownership".
const keywords: ReadonlyArray<[RegExp, Art]> = [
  [/\b(mobile|android|ios)\b/, "phone"],
  [/\b(research|investigate|discover|discovery|search)\b/, "research"],
  [/\b(tests?|testing|qa|benchmark)\b/, "testTube"],
  [/\b(approval|approve|human|gate|security)\b/, "gate"],
  [/\b(review|verification|verify|audit|assess|check)\b/, "shield"],
  [/\b(lint|linter)\b/, "linter"],
  [/\b(inbox|triage|intake|issues?|classify)\b/, "inbox"],
  [/\b(draft|write|docs|document|spec)\b/, "draft"],
  [/\b(plan|design|architecture|proposal)\b/, "plan"],
  [/\b(debug|fix|correct|repair)\b/, "correct"],
  [/\b(implement|build|develop|code|coding|compile|patch)\b/, "terminal"],
  [/\b(ship|launch|deploy|publish|release)\b/, "rocket"],
  [/\b(merge|pr|pull)\b/, "pull"],
  [/\b(handoff|notify|email|send)\b/, "handoff"],
  [/\b(metrics|analytics|report|dashboard)\b/, "report"],
  [/\b(migration|sync|retry|revise)\b/, "sync"],
  [/\b(bot|worker|agent|assistant)\b/, "bot"],
  [/\b(monitor|health)\b/, "pulse"],
];
export function stageArt(name: string, override?: unknown, nested = false): Art {
  if (isArt(override)) return override;
  const key = name
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, "-");
  return (
    stages.get(key) ??
    (isArt(key) ? key : undefined) ??
    stages.get(key.split("-").at(-1) ?? "") ??
    keywords.find(([pattern]) => pattern.test(key))?.[1] ??
    (nested ? "factory" : "module")
  );
}
