---
name: clean-code
description: "Trigger: implementation clarity, naming, duplication. Improve comprehension while preserving authorized behavior."
license: MIT
metadata:
  author: koard-kit contributors
  version: "0.1.0"
---
## Activation Contract
Load while implementing or reviewing an authorized change whose clarity affects maintenance. Do not turn a local task into repository-wide cleanup.

## Hard Rules
Follow the repository's conventions. Prefer explicit names, cohesive functions, and visible side effects. Keep comments that explain constraints or non-obvious decisions; never compress code to meet a line budget.

## Decision Gates
Extract shared behavior only when its semantics and invariants are genuinely shared. Preserve deliberate differences between callers. Treat changed output, errors, ordering, or persistence as behavior changes, not cosmetic cleanup.

## Execution Steps
1. Read the changed path and its callers; identify ambiguous names and hidden assumptions.
2. Make the smallest improvement that clarifies the authorized behavior.
3. Keep error handling and ownership responsibilities visible; reuse established helpers.
4. Run affected checks after edits and inspect the diff for unrelated churn or lost context.

## Output Contract
Report the clarity improvement, preserved behavior, checks, and any deferred cleanup. In a read-only review, recommend edits without applying them.
