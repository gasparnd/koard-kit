---
description: "Fixture orchestrator"
mode: "primary"
permissions:
  - action: "subagent"
    resource: "*"
    effect: "deny"
  - action: "subagent"
    resource: "koard-architect"
    effect: "allow"
  - action: "subagent"
    resource: "koard-developer"
    effect: "allow"
  - action: "subagent"
    resource: "koard-qa"
    effect: "allow"
  - action: "subagent"
    resource: "koard-reviewer"
    effect: "allow"
---
# Fixture

Coordinate the approved task.

## Delegation

Work inline by default. Delegate only when the approved task and applicable rules justify it. Do not run every specialist by default.

## Core references

- Agents: `koard-architect`, `koard-developer`, `koard-qa`, `koard-reviewer`.
- Skills: `koard-tdd`. Load a skill with the native skill tool only when needed.
