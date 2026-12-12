export const feature = `schemaVersion: "0.1"
name: Feature delivery

repositories:
  - owner: acme
    name: web-app

workerDefaults:
  model: claude-sonnet-4-5

blueprint:
  worker: foreman
  start:
    to: triage

  stages:
    triage:
      worker: triage-agent
      prompt: Classify the incoming issue.
      to:
        - stage: plan
          when: Feature request
        - stage: implement
          when: Quick fix

    plan:
      worker: planner
      prompt: Draft an implementation plan.
      to: implement

    implement:
      worker: developer
      prompt: Write code and run tests.
      to: review

    review:
      worker: reviewer
      prompt: Check the patch and test results.
      gates:
        approval:
          prompt: Is this change ready to ship?
          outputs: Approve or request changes.
      to:
        - stage: ship
          when: Approved
        - stage: implement
          when: Changes requested

    ship:
      worker: release-agent
      prompt: Merge the change and publish.
      to: end
`;
export const blank = `schemaVersion: "0.1"
name: Untitled factory
repositories: []
workerDefaults:
  model: claude-sonnet-4-5
`;
export const nested =
  blank.replace("Untitled factory", "Release checks") +
  `
blueprint:
  worker: foreman
  start:
    to: verify
  stages:
    verify:
      worker: qa
      start:
        to: test
      stages:
        test:
          worker: tester
          prompt: Run the test suite.
          to: audit
        audit:
          worker: qa
          prompt: Inspect the results.
          to: end
      to: release
    release:
      worker: foreman
      prompt: Publish the release notes.
      to: end
`;
