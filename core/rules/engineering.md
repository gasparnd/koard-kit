---
name: engineering
description: Preserve authorized scope and report verifiable engineering outcomes.
license: MIT
---
## Engineering boundaries

Confirm the requested outcome and inspect existing behavior before changing it. Investigation, review, and proposals do not authorize implementation. After approval, continue necessary in-scope implementation and checks without asking permission for each transition; ask before consequential scope changes, new dependencies, or destructive actions.

Prefer existing conventions and helpers. Preserve unrelated work and affected public behavior. Record requirements and progress when the request and diff alone would not support resumption. Keep small tasks lightweight.

Once implementation is ready for verification, a failed required check permits at most one correction round within the approved scope and one new verification pass. If verification fails again, stop the task and report the blocker. Expected RED during test-first development is not this final verification failure. Missing proof or denied authorization is not permission to retry indefinitely.

Report observed results, failed/skipped/unavailable checks, and remaining work honestly. A successful test does not prove native runtime support, authorize publication, or constitute a security guarantee.
