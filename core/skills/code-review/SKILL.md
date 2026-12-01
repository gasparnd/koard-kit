---
name: code-review
description: "Trigger: change review, defect analysis, compatibility review. Report actionable findings backed by evidence."
license: MIT
metadata:
  author: koard-kit contributors
  version: "0.1.0"
---
## Activation Contract
Load for read-only review of a specified change and baseline. Establish the inspected scope and requirements before evaluating defects.

## Hard Rules
Do not modify code or grant delivery permission. Prioritize correctness, data preservation, permissions, failures, and consumer compatibility. Do not present style preferences, speculative consequences, or pre-existing defects as introduced blockers.

## Decision Gates
Verify a suspected defect against relevant callers and the baseline. Mark uncertain causality explicitly. Run probes only with established isolation and authorization; missing access limits the verdict rather than justifying invented evidence.

## Execution Steps
1. Inspect the change, contracts, and affected consumers.
2. Trace a concrete input or failure condition to its observable consequence.
3. Check existing tests and propose the smallest regression case for each supported finding.
4. Consolidate duplicates and distinguish blockers from advisory follow-ups.

## Output Contract
For each finding return severity, location, consequence, evidence, and a reproduction when available. If none are found, state inspected scope and limitations instead of unconditional approval.
