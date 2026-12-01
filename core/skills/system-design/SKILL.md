---
name: system-design
description: "Trigger: system boundaries, scaling, distributed workflows. Compare designs against explicit requirements and failure modes."
license: MIT
metadata:
  author: koard-kit contributors
  version: "0.1.0"
---
## Activation Contract
Load for a system-level decision involving components, data flow, capacity, or external dependencies. Design investigation does not authorize implementation.

## Hard Rules
Start with observed constraints and existing components. Do not invent traffic, latency, availability, or cost measurements. Avoid new services and distributed coordination when a simpler design meets the requirements.

## Decision Gates
Ask for a missing requirement only when it changes the choice. Treat irreversible data changes and new infrastructure as explicit approval boundaries. Recommend a bounded experiment when evidence, rather than preference, can settle a tradeoff.

## Execution Steps
1. Identify actors, trust boundaries, sources of truth, and read/write paths.
2. Describe consistency, ownership, failure recovery, and dependency outages for the proposed flow.
3. Compare the smallest viable alternatives against stated capacity and operational constraints.
4. Specify compatibility, rollout, rollback limits, and checks without executing them.

## Output Contract
Return a recommendation, alternatives with consequences, evidence, assumptions, affected boundaries, and validation needs. Identify decisions that remain human-owned.
