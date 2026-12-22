---
title: Plan - Feature: Era9 Phase10 Adaptive Workspace Engine Default
ticket: local://CGK:CGK-Plan-Era9-Phase10-Adaptive-Workspace-Engine-Default-2026-12
status: in-progress
priority: medium
state: 
due: 
appetite: M
version: 9.0.0
impact: major
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era9-Phase10-Adaptive-Workspace-Engine-Default-2026-12
agent: Codex
branch: feat/v9.0-adaptive-workspace-engine-default
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-22
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-3b1cf8c5
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 25fe390ea0406428a2e9043f28e9a37ff86ef0a2879622f47a988d71c0e8d419
---
# Era9 Phase10 Adaptive Workspace Engine Default

## Summary

Wire the benchmark-gated Adaptive Workspace Engine configuration as the default policy for ContextPlane v9.0.0, unifying Era 9 capabilities (incremental indexing, bounded hybrid retrieval, structural evidence compression, adaptive navigation, scoped federation, coordinated working sets) with safe fallback and release verification.

## Context

Era 9 Milestone 3 Phase 10 (`v9.0.0`) concludes Era 9 (`v8.1`–`v9.0`). All prerequisite phases are shipped on `main`. This phase adds an explicit benchmark-gate evaluation/default resolver, cleans up remaining duplicate roadmap lines, bumps to `9.0.0`, and prepares for npm publish.

## Open questions

None

## Acceptance criteria

- [x] AC1: Benchmark-gated adaptive workspace engine default policy resolves defaults deterministically, verifies Era 9 thresholds (weighted session token cost drop >= 45%, warm navigation p95 drop >= 50%, zero regression) with safe fallback when any gate fails, and passes typecheck, build, targeted Vitest tests, and tarball smoke check. Version is bumped to 9.0.0 and Era 9 Milestone 3 is marked Shipped in docs/ROADMAP.md. verified: Typecheck and build passed; 36 targeted Vitest tests passed; ratchet passed (40 sessions, 697 tool-schema tokens); v9.0.0 tarball smoke passed using temporary offline cache; roadmap Phase 10 checked and Milestone 3 Shipped.

## Steps

- [x] Implement adaptive workspace engine default policy & benchmark gate helper, export cleanly, add tests, clean up docs/ROADMAP.md and mark Era 9 M3 shipped, bump to 9.0.0, and verify typecheck/build/tests/eval (AC1) verified: Implemented and exported immutable gated profiles, covered thresholds and fallback with targeted tests, bumped both package versions, updated roadmap, and passed typecheck/build/ratchet/tarball smoke.

## Risks

Enabling aggressive defaults without verifying gates could regress discovery or token cost; require explicit pass on all gates before selecting the adaptive profile and fall back cleanly otherwise.

## Out of scope

Publishing npm packages directly inside Codex sandbox (handled by host shell after PR merge).

## Notes

Aaron approved looping through all remaining roadmap work via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-22 16:13 UTC, Codex (handoff): Done: Implemented v9.0.0 adaptive defaults, release metadata and roadmap; AC1 and implementation step ticked; typecheck, build, 36 targeted tests, ratchet and tarball smoke passed.; Next: Host shell independent review, git/PR and npm publication.; Open: none; Tree: 8 dirty file(s)
- 2026-12-22 16:14 UTC, Gemini (review: pass): Independent read-only review passed: inclusive finite benchmark gates, deterministic immutable configs, safe fallback with reasons, additive exports; typecheck, build, 36/36 tests, ratchet, and tarball smoke passed [reviewer: subagent-3b1cf8c5]
