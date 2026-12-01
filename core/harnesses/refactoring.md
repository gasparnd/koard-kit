---
name: refactoring
description: "Trigger: authorized behavior-preserving refactor. Restructure with baseline evidence and explicit compatibility boundaries."
license: MIT
metadata:
  author: koard-kit contributors
  version: "0.1.0"
agents: [architect, developer, qa, reviewer]
skills: [odd, refactoring, architecture, clean-code, testing, delegation]
---
## Activation Contract
Load for an authorized refactoring with a concrete structural goal and preserved behavior. A request to evaluate possible improvements does not authorize edits.

## Hard Rules
Work inline by default; roles are optional, not a pipeline. Preserve public contracts, errors, ordering, and persistence. Do not mix features or bug fixes into the refactor. Dependencies, destructive operations, commits, push, and publication need explicit approval.

## Decision Gates
If a behavior change is necessary, return it as a scope decision. Use baseline characterization rather than artificial RED for unchanged behavior. After failed required verification, allow one correction round and one new verification pass; if verification fails again, stop and report the blocker.

## Execution Steps
1. Inspect boundaries and callers; define the structural goal and compatibility checks.
2. Record baseline results for representative inputs before editing.
3. Make the smallest coherent restructuring within authorized surfaces, reusing invariant-preserving helpers.
4. Compare outputs, errors, status, and side effects against baseline; run affected tests and inspect the diff for scope drift.

## Output Contract
Return the improvement, preserved contracts, before/after evidence, checks, and blockers. Do not call an unverified equivalence proven or infer delivery authorization.
