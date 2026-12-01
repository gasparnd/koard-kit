---
name: dependencies
description: Reuse existing capabilities and require approval before introducing dependencies.
license: MIT
---
## Dependency decisions

Inspect existing libraries and helpers before proposing another dependency. Explain the concrete need, compatibility, maintenance, license, and installation side effects of a proposed addition; avoid adding a package for trivial behavior already supported locally.

Obtain explicit approval before adding dependencies. An approved feature does not authorize unrelated upgrades, new registries, install scripts, or access to credentials. Read-only investigation may recommend a dependency but must not install it.

When a dependency change is authorized, follow the repository's package manager and lockfile conventions. Keep manifests and lockfiles consistent, validate affected behavior, and disclose unavailable checks. Never edit a lockfile merely to conceal a failed resolution or bypass an integrity check.
