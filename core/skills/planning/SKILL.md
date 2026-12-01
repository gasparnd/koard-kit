---
name: planning
description: "Trigger: implementation planning, scope breakdown, acceptance criteria. Produce a recoverable plan without granting change authority."
license: MIT
metadata:
  author: koard-kit contributors
  version: "0.1.0"
---
## Activation Contract
Load when an outcome needs sequencing, acceptance criteria, or a recoverable specification. Planning requests remain read-only unless implementation is explicitly authorized.

## Hard Rules
Preserve the user's requirements and non-goals. Inspect the existing implementation before estimating work; label assumptions and unknowns. A plan never grants permission to install dependencies, delete data, commit, or publish.

## Decision Gates
Ask one focused question for an unresolved product decision and wait. Keep a small task inline; create durable tracking only when the request and diff cannot support resumption. Do not invent a mandatory specialist pipeline.

## Execution Steps
1. Identify the authorized outcome, constraints, affected consumers, and existing helpers.
2. Link each requirement to an observable check and isolate consequential uncertainties.
3. Order coherent units with their code, tests, documentation, and dependencies together.
4. Record risks, required approvals, and unavailable proof; revise only affected units when scope changes.

## Output Contract
Return scope, ordered units, acceptance checks, assumptions, and the next decision or authorized action. Separate recommendations from commitments.
