---
name: feature-development
description: "Trigger: approved feature implementation. Guide scoped delivery with observable checks."
license: MIT
metadata:
  author: koard-kit contributors
  version: "0.1.0"
agents: [developer, orchestrator]
skills: [tdd]
---
## Activation Contract

The orchestrator loads this harness when an approved feature needs an implementation workflow. Do not treat a request for investigation or a proposal as permission to implement.

## Hard Rules

Work inline by default. Delegate only for a concrete reason and within the available permissions; the listed roles are not a mandatory pipeline.
Preserve unrelated work. Ask before scope changes, new dependencies, destructive actions, commits, push, or publication unless that exact action already has explicit authorization.
This fixture defines no automatic retry loop. Stop on a failed required check and report the blocker rather than claiming completion.

## Decision Gates

- If the intended outcome is unclear, ask one focused question and wait.
- If a meaningful runnable test exists, use test-first development; otherwise explain the exception.

## Execution Steps

1. Confirm the authorized outcome, constraints, and acceptance criteria.
2. Inspect the relevant code and establish the smallest coherent change.
3. Observe RED, implement GREEN, and refactor while tests stay green when applicable.
4. Check the requested behavior and affected existing behavior. Record only observed results.

## Output Contract

Report the outcome, checks and their results, remaining blockers, and next action. Do not claim installation, runtime support, or publication from generated files alone.
