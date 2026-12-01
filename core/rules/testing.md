---
name: testing
description: Verify observable behavior and preserve affected consumers with honest evidence.
license: MIT
---
## Testing evidence

Check the requested outcome through the public interface, including output, errors, exit status, and persistent effects where applicable. Protect existing behavior of affected consumers; do not merely assert the implementation's internal shape.

For an authorized behavior change with a meaningful deterministic test, observe RED before implementation and GREEN afterward. For behavior-preserving refactoring, establish a baseline and compare results. Explain unavailable runners or structural-only checks instead of inventing a failure or a pass.

Keep mutating checks isolated from real credentials, configuration, and user data. Read-only roles may run authorized isolated probes, not edit repository tests. Follow the common bounded verification policy and report failed, skipped, or inconclusive checks explicitly.
