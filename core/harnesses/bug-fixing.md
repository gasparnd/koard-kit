---
name: bug-fixing
description: "Trigger: authorized bug fix. Reproduce the failure, correct its cause, and preserve affected behavior."
license: MIT
metadata:
  author: koard-kit contributors
  version: "0.1.0"
agents: [developer, qa, reviewer]
skills: [odd, debugging, tdd, testing, delegation]
---
## Activation Contract
Load for an authorized fix with expected behavior and a reported failure. A diagnosis-only request remains read-only. Obtain missing reproduction inputs before claiming the defect is understood.

## Hard Rules
Work inline by default; referenced roles are optional responsibilities. Preserve unrelated behavior and user state. Do not install dependencies, perform destructive operations, commit, push, or publish without explicit authorization.

## Decision Gates
Use an isolated reproduction and distinguish product defects from environment or fixture failures. If a required verification fails, allow one correction round within scope and one new verification pass. If verification fails again, stop and report the blocker.

## Execution Steps
1. Inspect the reported path and reproduce the failure through its public interface.
2. Identify the root cause and affected consumers; add a meaningful regression test and observe RED before fixing.
3. Apply the smallest correction, observe GREEN, and refactor only while checks remain green. Explain any unavailable test-first proof.
4. Verify the original reproduction and affected behavior; update necessary documentation without expanding scope.

## Output Contract
Return the cause, fix, reproduction and regression results, unresolved limitations, and next action. Missing reproduction or runtime evidence remains explicit, not a success claim.
