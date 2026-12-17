import { stringify } from "yaml";
import type { Factory } from "../factory";
import catalog from "./catalog.json";

type Trigger = { provider: string; event: string };
type Automation = { triggers: Trigger[]; stage?: string; worker?: string };
export type Companion = { name: string; detail: string; automation?: Automation } & (
  | { index: number }
  | { content: string }
);
export type Example = Omit<(typeof catalog.items)[number], "files"> & { files: Companion[] };

function starterAutomation(
  name: string,
  provider: string,
  event: string,
  prompt: string,
): Companion {
  const automation = { triggers: [{ provider, event }] };
  return {
    name: "automations/" + name + "/automation.md",
    detail: provider + " · " + event,
    automation,
    content: "---\n" + stringify(automation) + "---\n\n" + prompt + "\n",
  };
}

export const featureFiles = [
  starterAutomation(
    "teams-mention",
    "teams",
    "app_mention",
    "Triage the request in the Teams mention. Use the thread for context and identify the expected behavior.",
  ),
  starterAutomation(
    "linear-issue",
    "linear",
    "agent_session_created",
    "Triage the Linear issue. Use the issue description and acceptance criteria to choose a delivery path.",
  ),
];

export const findExample = (name: string): Example | undefined =>
  catalog.items.find((item) => item.name === name);
const noFiles: Companion[] = [];
export function filesFor(factory?: Factory): Companion[] {
  if (factory?.schemaVersion === "v1alpha1") return findExample(factory.name)?.files ?? noFiles;
  if (
    factory?.schemaVersion === "0.2.0" &&
    factory.name === "Feature delivery" &&
    factory.blueprint &&
    !("extends" in factory.blueprint)
  )
    return featureFiles;
  return noFiles;
}

const brands = new Map([
  ["teams", { name: "Microsoft Teams", logo: "microsoft-teams" }],
  ["linear", { name: "Linear", logo: "linear-icon" }],
  ["slack", { name: "Slack", logo: "slack-icon" }],
  ["github", { name: "GitHub", logo: "github-icon" }],
  ["jira", { name: "Jira", logo: "jira" }],
  ["schedule", { name: "Schedule", logo: "" }],
]);
export function brand(provider: string) {
  const item = brands.get(provider);
  return {
    name: item?.name ?? provider,
    src: item?.logo ? "./providers/" + item.logo + ".svg" : "",
  };
}
const eventNames = new Map([
  ["app_mention", "App mentioned"],
  ["agent_session_created", "New agent session"],
  ["cron_fired", "Scheduled run"],
  ["message_dm", "Direct message"],
  ["pull_request_labeled", "PR labeled"],
  ["pull_request_review_submitted", "PR review submitted"],
]);
function eventName(event: string) {
  return eventNames.get(event) ?? event.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
}

export type TriggerGroup = {
  provider: string;
  stage: string;
  files: Companion[];
  events: string[];
};
export function triggerGroups(files: Companion[]) {
  const groups: TriggerGroup[] = [];
  for (const file of files) {
    const automation = file.automation;
    if (!automation || automation.worker) continue;
    const stage = automation.stage ?? "start";
    for (const { provider, event } of automation.triggers) {
      let group = groups.find((g) => g.stage === stage && g.provider === provider);
      if (!group) {
        group = { provider, stage, files: [], events: [] };
        groups.push(group);
      }
      if (!group.files.includes(file)) group.files.push(file);
      group.events.push(eventName(event));
    }
  }
  return groups;
}
