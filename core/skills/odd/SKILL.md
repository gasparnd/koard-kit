---
name: odd
description: "Trigger: engineering tasks and authorized implementation. Apply a lightweight outcome-driven workflow."
license: MIT
metadata:
  author: koard-kit contributors
  version: "0.1.0"
---
## Activation Contract

Use for an engineering task that needs scope, implementation, or verification. Apply only the stages relevant to the assigned role; a specialist does not inherit orchestration authority.

## Hard Rules

Distinguish authorization to investigate from authorization to change. Work inline by default and avoid mandatory role pipelines. Keep the user in control of scope, dependencies, destructive actions, and delivery.

## Decision Gates

- If a consequential requirement is unclear, ask one focused question and wait.
- If the request and diff cannot support resumption, keep a concise specification and progress record using the project's existing conventions.
- If a required check fails after implementation, permit one correction round within scope and one new verification pass. If verification fails again, stop and report the blocker.

## Execution Steps

1. Establish the authorized outcome, constraints, and observable acceptance criteria.
2. Explore the existing code proportionately; identify assumptions and affected behavior.
3. Implement the smallest coherent change, using test-first development when a meaningful runnable test exists.
4. Verify the outcome and affected existing behavior. Distinguish observed results from assumptions and unavailable proof.
5. Update necessary documentation and progress without creating unnecessary process artifacts.

## Output Contract

Report the outcome, covered requirements, checks and results, open blockers, and next action. Never label incomplete verification as successful or infer delivery authorization from completion.
