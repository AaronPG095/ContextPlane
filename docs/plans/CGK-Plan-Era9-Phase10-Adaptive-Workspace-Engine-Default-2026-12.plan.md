---
title: Plan - Feature: Era9 Phase10 Adaptive Workspace Engine Default
ticket: local://CGK:CGK-Plan-Era9-Phase10-Adaptive-Workspace-Engine-Default-2026-12
status: planned
priority: medium
state: 
due: 
appetite: M
version: 9.0.0
impact: major
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era9-Phase10-Adaptive-Workspace-Engine-Default-2026-12
agent: Codex
---
# Era9 Phase10 Adaptive Workspace Engine Default

## Summary

Wire the benchmark-gated Adaptive Workspace Engine configuration as the default policy for ContextPlane v9.0.0, unifying Era 9 capabilities (incremental indexing, bounded hybrid retrieval, structural evidence compression, adaptive navigation, scoped federation, coordinated working sets) with safe fallback and release verification.

## Context

Era 9 Milestone 3 Phase 10 (`v9.0.0`) concludes Era 9 (`v8.1`–`v9.0`). All prerequisite phases are shipped on `main`. This phase adds an explicit benchmark-gate evaluation/default resolver, cleans up remaining duplicate roadmap lines, bumps to `9.0.0`, and prepares for npm publish.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Benchmark-gated adaptive workspace engine default policy resolves defaults deterministically, verifies Era 9 thresholds (weighted session token cost drop >= 45%, warm navigation p95 drop >= 50%, zero regression) with safe fallback when any gate fails, and passes typecheck, build, targeted Vitest tests, and tarball smoke check. Version is bumped to 9.0.0 and Era 9 Milestone 3 is marked Shipped in docs/ROADMAP.md.

## Steps

- [ ] Implement adaptive workspace engine default policy & benchmark gate helper, export cleanly, add tests, clean up docs/ROADMAP.md and mark Era 9 M3 shipped, bump to 9.0.0, and verify typecheck/build/tests/eval (AC1)

## Risks

Enabling aggressive defaults without verifying gates could regress discovery or token cost; require explicit pass on all gates before selecting the adaptive profile and fall back cleanly otherwise.

## Out of scope

Publishing npm packages directly inside Codex sandbox (handled by host shell after PR merge).

## Notes

Aaron approved looping through all remaining roadmap work via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
