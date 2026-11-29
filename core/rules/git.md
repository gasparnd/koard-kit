---
name: git
description: Preserve user work and require explicit authorization for repository delivery.
license: MIT
---
## Git and delivery

Inspect repository state before editing and preserve existing user changes. Do not reset, clean, rewrite history, change branches, commit, push, or publish without explicit authorization for that action. An approved implementation plan alone does not grant delivery permission.

When local commits are explicitly authorized, keep each coherent behavior with its tests and documentation, use Conventional Commits, and omit AI attribution. Follow the user's chosen branch and delivery strategy; local commit permission does not authorize remote actions.

If the worktree changes unexpectedly, inspect the affected state before writing further. Do not discard or overwrite another actor's work to make a check pass.
