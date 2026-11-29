---
name: feature-development
description: "Trigger: approved feature implementation. Deliver a bounded change with acceptance checks and explicit approvals."
license: MIT
metadata:
  author: koard-kit contributors
  version: "0.1.0"
agents: [architect, developer, qa, reviewer]
skills: [odd, tdd, delegation]
---
## Activation Contract

The orchestrator loads this workflow for an approved feature. Required input: intended outcome, authorized scope, constraints, and acceptance criteria. A proposal or investigation request does not authorize source changes.

## Hard Rules

Work inline by default. The referenced roles are available responsibilities, not mandatory phases. Do not broaden scope, install new dependencies, perform destructive operations, commit, push, or publish without explicit authorization for the action.

## Decision Gates

- Ask one focused question and wait when a consequential product decision is unresolved.
- Use test-first development when a meaningful deterministic test exists; otherwise explain the exception.
- After a failed required verification, allow one correction round within the approved scope and one new verification pass. If verification fails again, stop the task and present the blocker.

## Execution Steps

1. Confirm the authorized outcome and inspect the current implementation.
2. Record a small recoverable specification only when the request and diff would not suffice for resumption.
3. Implement a coherent change and its tests. Delegate only when the delegation skill identifies a concrete reason.
4. Check acceptance criteria, affected existing behavior, and documentation. Request independent verification when consequences justify it.
5. Finish only with observed evidence or an explicit blocked outcome. Do not turn a missing runner or denied action into an automatic retry loop.

## Output Contract

Return the delivered outcome, commands and results, remaining risks or blockers, and next action. Completion does not authorize delivery and does not prove compatibility with an untested runtime.
