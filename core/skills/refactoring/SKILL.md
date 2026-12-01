---
name: refactoring
description: "Trigger: behavior-preserving restructuring. Improve internal design without changing consumer contracts."
license: MIT
metadata:
  author: koard-kit contributors
  version: "0.1.0"
---
## Activation Contract
Load for an explicitly authorized internal restructuring with a stated maintainability goal. Keep bug fixes and feature changes outside the refactoring scope unless separately approved.

## Hard Rules
Preserve public signatures, output, errors, ordering, side effects, and persisted formats. Characterize current behavior before edits. Do not add abstractions or dependencies merely to satisfy a preferred pattern.

## Decision Gates
If a suspected bug appears, report it separately rather than silently changing behavior. If preservation cannot be checked, identify missing proof before consequential edits. A behavior-preserving refactor need not manufacture a failing test.

## Execution Steps
1. Identify the duplication or coupling to remove and all affected callers.
2. Record baseline behavior with focused characterization checks and relevant existing tests.
3. Restructure in small coherent steps using existing helpers and ownership boundaries.
4. Compare the same inputs before and after; rerun regression checks and inspect unrelated changes.

## Output Contract
Return the structural improvement, preserved contracts, comparison evidence, and remaining risks. Report intentional behavior changes as separate decisions, not refactoring success.
