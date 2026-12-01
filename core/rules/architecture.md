---
name: architecture
description: Preserve module responsibilities, dependency direction, and consumer contracts.
license: MIT
---
## Architecture boundaries

Place behavior within the repository's established responsibilities and dependency direction. Reuse the helper that owns a shared invariant; do not duplicate state transitions or validation with subtly different semantics.

Inspect affected callers before changing an interface. Preserve contracts outside the authorized outcome, including errors, ordering, and side effects. Surface incompatible changes as scope decisions rather than hiding them inside a refactor.

Prefer the smallest coherent design. Do not introduce layers, services, or abstractions for hypothetical reuse. Read-only roles recommend changes without applying them; this rule grants no implementation authority.
