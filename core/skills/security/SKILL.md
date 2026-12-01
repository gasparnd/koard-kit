---
name: security
description: "Trigger: trust boundaries, permissions, secrets, untrusted input. Inspect security consequences without expanding access."
license: MIT
metadata:
  author: koard-kit contributors
  version: "0.1.0"
---
## Activation Contract
Load when a change crosses a trust boundary or handles credentials, permissions, external input, or sensitive data. Keep investigation read-only unless changes are explicitly authorized.

## Hard Rules
Never print, copy, or persist credentials. Do not probe external targets or reuse authenticated sessions without explicit authorization for destination, operation, and identity. Markdown instructions are not a sandbox or an executable security boundary.

## Decision Gates
Require approval before changing permissions or performing destructive tests. Use synthetic isolated data for reproductions. If a safe check cannot establish the claim, report the limitation instead of weakening a guard.

## Execution Steps
1. Identify assets, actors, entry points, and trust boundaries affected by the change.
2. Trace input validation, authorization, path handling, and secret exposure through failures as well as success.
3. Compare proposed controls with actual enforcement and least-privilege requirements.
4. Recommend the smallest mitigation and a safe regression check; redact sensitive evidence.

## Output Contract
Return concrete risks, evidence, affected boundaries, mitigations, and unavailable proof. Do not certify security from declarations or successful happy-path tests alone.
