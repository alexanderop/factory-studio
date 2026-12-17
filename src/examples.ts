export const feature = `schemaVersion: "0.2.0"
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
export const blank = `schemaVersion: "0.2.0"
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

export const engineering = `schemaVersion: "0.2.0"
name: Engineering review
repositories:
  - owner: acme
    name: storefront
workerDefaults:
  model: claude-sonnet-4-5

blueprint:
  worker: foreman
  start:
    to:
      - stage: research
        when: Needs investigation
      - stage: work
        when: Already scoped
  stages:
    research:
      worker: researcher
      prompt: Reproduce the issue and document the expected behavior.
      to: work
    work:
      worker: tech-lead
      start:
        to: design
      stages:
        design:
          worker: tech-lead
          prompt: Describe the smallest change that meets the acceptance criteria.
          to: build
        build:
          worker: developer
          prompt: Implement the change and cover it with a regression test.
          to: checks
        checks:
          worker: tester
          prompt: Run the tests and compare the results with the acceptance criteria.
          to:
            - stage: end
              when: All checks pass
            - stage: build
              when: Tests fail
      to: review
    review:
      worker: reviewer
      prompt: Summarize the patch and test evidence for the maintainer.
      gates:
        signoff:
          prompt: Is this change ready to merge?
          outputs: Approve or explain the requested changes.
      to:
        - stage: end
          when: Approved
        - stage: work
          when: Changes requested
`;
