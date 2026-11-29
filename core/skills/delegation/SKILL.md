---
name: delegation
description: "Trigger: deciding whether the orchestrator should delegate a bounded task. Preserve scope and evidence."
license: MIT
metadata:
  author: koard-kit contributors
  version: "0.1.0"
---
## Activation Contract

The orchestrator uses this skill when delegation may improve an authorized task. Specialists do not gain delegation authority by reading it. Prefer direct work when no concrete delegation reason exists.

## Hard Rules

Use only the host's available native delegation mechanism and permitted agents. Do not simulate unavailable delegation with hidden subprocesses or claim a worker ran when it did not. Task size, file count, or a desire to use every role is not sufficient justification.

## Decision Gates

- Delegate a read-only map when extensive exploration is needed to decide the route.
- Delegate independent bounded units when they can run without overlapping edits; use isolated worktrees for parallel writers and obtain required branch/worktree authorization.
- Delegate a bounded unit when accumulated context impairs reliable continuation.
- Obtain independent verification for changes with consequential data, security, compatibility, concurrency, or environment risks.

## Execution Steps

1. Name the reason and select the smallest useful role, not a fixed pipeline.
2. Supply the exact objective, relevant evidence, allowed edit surfaces for writers, shared invariants, verification commands, and return contract.
3. Await required results, inspect evidence, and integrate only in-scope work. Missing evidence is a blocker, not success.

## Output Contract

Summarize the delegated outcome, verification evidence, unresolved decisions, and temporary paths. Return product decisions to the user; do not expand permissions through a handoff.
