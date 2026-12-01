---
name: architecture
description: "Trigger: module boundaries, dependency direction, architectural changes. Preserve contracts with the smallest coherent design."
license: MIT
metadata:
  author: koard-kit contributors
  version: "0.1.0"
---
## Activation Contract
Load when deciding where behavior belongs or changing dependencies between modules. Inspect the actual call paths before recommending a structure.

## Hard Rules
Reuse existing boundaries and invariant-preserving helpers. Keep domain decisions separate from external I/O where the project supports that distinction. Do not introduce layers, interfaces, or patterns solely for hypothetical reuse.

## Decision Gates
Distinguish an internal reorganization from a public contract change. Return incompatible consumer changes to the orchestrator for a scope decision. If the current structure already satisfies the outcome, explain why no architectural change is needed.

## Execution Steps
1. Map entry points, dependency direction, data ownership, and affected consumers.
2. Locate validation and state transitions that must remain consistent across callers.
3. Propose the smallest boundary change with explicit interfaces and failure responsibilities.
4. Identify migration, compatibility, and regression checks; implement only within separately authorized surfaces.

## Output Contract
Return the chosen boundary, evidence, rejected alternatives, affected contracts, and checks. A design recommendation is not implementation approval.
