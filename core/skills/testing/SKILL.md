---
name: testing
description: "Trigger: acceptance checks, regression coverage, independent verification. Test observable behavior in isolated state."
license: MIT
metadata:
  author: koard-kit contributors
  version: "0.1.0"
---
## Activation Contract
Load to design or execute checks for an assigned outcome. Read-only verification may run isolated probes but does not authorize repository edits.

## Hard Rules
Derive assertions from requirements, not implementation details. Check output, errors, exit status, and persistent effects where relevant. Isolate HOME, configuration, temporary files, and credentials; never silently use real user state.

## Decision Gates
Use deterministic tests when a meaningful oracle exists. Explain structural or manual verification exceptions. Treat unavailable runners and inconclusive probes as missing proof, not success; separate baseline failures from introduced regressions.

## Execution Steps
1. Map each requirement and affected consumer to an observable check.
2. Exercise the public interface with representative success, boundary, and failure cases required by the behavior.
3. Run focused checks and the applicable suite, recording exact commands and results.
4. Apply the common bounded correction policy; identify temporary paths for cleanup by their owner.

## Output Contract
Return a verdict per requirement, observed results, failed or skipped checks, and reproducible blockers. Coverage counts alone do not prove correctness or runtime compatibility.
