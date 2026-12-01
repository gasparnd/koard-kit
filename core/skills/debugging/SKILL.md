---
name: debugging
description: "Trigger: bug reproduction, failing tests, unexpected behavior. Diagnose with evidence before changing code."
license: MIT
metadata:
  author: koard-kit contributors
  version: "0.1.0"
---
## Activation Contract
Load for a reported failure or unexplained result. Establish expected and actual behavior before proposing a fix; diagnosis alone does not authorize edits.

## Hard Rules
Use isolated reproductions without real credentials or production data. Do not expose secrets in logs, disable guards to make a probe pass, or equate a test-fixture failure with a product defect.

## Decision Gates
If reproduction is unavailable, report the missing input or environment rather than asserting a root cause. Ask before instrumentation with new access or side effects. Stop an experiment when its result cannot distinguish competing hypotheses.

## Execution Steps
1. Capture the exact input, observable failure, version, and relevant environment constraints.
2. Reproduce through the public interface and reduce to the smallest failing case.
3. Trace the failing path and compare plausible causes against observed evidence.
4. Identify the responsible invariant and a regression check; apply a fix only when authorized.

## Output Contract
Return reproduction steps, observations, supported cause or remaining hypotheses, and the smallest next check. Never present speculation as a verified diagnosis.
