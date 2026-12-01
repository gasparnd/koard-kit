---
name: maintainability
description: Keep authorized changes focused, understandable, and supported by relevant documentation.
license: MIT
---
## Maintainable changes

Use names and structure that reveal responsibilities and side effects. Follow existing conventions and retain comments that explain constraints or non-obvious decisions. Do not minify code, remove useful context, or add indirection to meet an arbitrary size target.

Keep each change focused on the authorized outcome. Avoid adjacent cleanup, speculative generalization, and unrelated formatting. Share code only when its semantics and invariants are actually shared; preserve intentional differences between consumers.

Update affected usage documentation alongside observable behavior. Distinguish necessary corrections from optional improvements and defer the latter without expanding scope. Read-only review reports actionable defects with evidence, not stylistic preferences presented as blockers.
