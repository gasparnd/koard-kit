# koard-kit repository instructions

## Current authorization

The user approved the architecture, technology direction, planning documents, and implementation plan. In-scope implementation may proceed once decisions blocking its stage are resolved. Necessary `.gitignore` additions are authorized. New dependencies, destructive operations, commits, push, and publication still require explicit approval.

## Sources of truth

Read the relevant documents before changing behavior:

- [Product requirements](docs/PRD.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Provider compatibility](docs/PROVIDER_COMPATIBILITY.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [Decisions and open questions](docs/DECISIONS.md)

Explicit user decisions supersede older requirements. Update affected documents when an authorized decision changes. Do not silently resolve conflicting requirements.

## Language

Use Spanish for conversation and planning documentation. Use English for code, identifiers, filenames, code comments, and technical agent/skill definitions, including these repository instructions.

## Engineering boundaries

- Keep the product lightweight: one package, a provider-independent Markdown Core, deterministic adapters, and CLI installation services.
- Do not build an inference runtime, workflow engine, database, background service, telemetry system, or credential manager.
- Distinguish execution tools from model providers. Copilot through OpenCode uses the OpenCode adapter; standalone Copilot CLI and cloud are out of scope.
- Reuse existing conventions and helpers; avoid unrelated edits and unjustified abstractions.
- Preserve user configuration, secrets, and unrelated files. Never overwrite shared instruction files without explicit authorization.

## ODD and delegation

Understand and authorize the requested outcome before editing. Work inline by default. Delegate only for a concrete reason: bounded exploration, independent parallel work, accumulated context, or independent high-risk verification. Do not require every task to traverse all five roles.

For substantial authorized work, keep requirements, progress, checks, and blockers recoverable. Give delegated agents precise scope, references, allowed edit surfaces, and expected verification. Do not import Gentle AI's automatic commit policy or require its Engram, CodeGraph, or RDD infrastructure in this product.

## Testing and evidence

Use observed RED → GREEN → REFACTOR for meaningful runnable behavior tests. Explain exceptions instead of inventing a failing test. Preserve affected existing behavior and report failed, skipped, or unavailable checks honestly.

Use temporary isolated roots for filesystem tests, including HOME and configuration paths. Never modify real provider configuration or inherit real credentials in tests. Provider documentation is not runtime validation.

Use Node 24. Run `npm run typecheck` for static checks and `npm test` for build plus the complete suite. `npm run test:unit` and `npm run test:integration` provide focused checks. The CLI supports initial OpenCode project setup and uninstall with preview and confirmation; global, other tools and update are explicitly unavailable. Native compatibility remains unverified. Do not claim the MVP or a release is complete. For passive documentation changes, use structural readback and link/consistency checks rather than artificial RED tests.

## Human approval

Within an approved plan, implementation, tests, refactoring, and in-scope corrections may proceed. Ask before scope changes, new dependencies, destructive operations, commits, push, or publication. Never add AI co-author attribution to commits. Report unsupported provider behavior and obtain approval for alternatives; do not silently emulate native delegation.
