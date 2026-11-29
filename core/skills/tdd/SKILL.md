---
name: tdd
description: "Trigger: behavior changes with a meaningful runnable test. Observe RED, implement GREEN, and refactor safely."
license: MIT
metadata:
  author: koard-kit contributors
  version: "0.1.0"
---
## Activation Contract

Use when an authorized behavior change has a clear expected outcome and a deterministic runnable test. Test framework presence alone does not make test-first development applicable. Read-only roles may derive and run isolated probes without modifying repository tests.

## Hard Rules

Observe failures rather than inventing RED evidence. Test through the public interface and assert observable output, errors, status, and persistent effects that the rule requires. Preserve affected existing behavior, not incidental implementation details.

## Decision Gates

- For passive documentation, unavailable runners, or no meaningful executable RED, explain the exception and use proportionate structural checks.
- If a test fails because its preparation is wrong, correct the test setup; do not describe that failure as evidence of the requested defect.

## Execution Steps

1. Identify the rule being changed and its observable acceptance criteria.
2. Add or prepare a focused test and observe it fail for the expected reason before implementing the fix.
3. Implement the minimum change and observe the focused test pass.
4. Refactor only while checks stay green; run affected regression checks and the applicable suite.
5. Apply the project's bounded final-verification correction policy instead of retrying indefinitely.

## Output Contract

Report the RED cause, GREEN result, refactoring checks, and every failed, skipped, or unavailable check. Keep temporary test state isolated and identify cleanup paths.
