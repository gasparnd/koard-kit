---
name: errors
description: Make failures observable and preserve state when an operation cannot complete safely.
license: MIT
---
## Failure handling

Handle failures at the boundary responsible for recovery or reporting. Preserve useful cause and operation context without exposing secrets. Do not swallow exceptions, convert partial failure into success, or change established error contracts outside scope.

Before retrying a side-effecting operation, establish whether it already took effect and whether repetition is safe. Respect existing retry limits and denied actions; never add an unbounded retry loop or silently substitute a different operation.

For partial writes or uncertain outcomes, preserve user data and recovery evidence. Revert only changes whose ownership and safe restoration are established; otherwise stop affected work and report the uncertainty. Do not erase evidence or overwrite concurrent changes to make recovery appear successful.
