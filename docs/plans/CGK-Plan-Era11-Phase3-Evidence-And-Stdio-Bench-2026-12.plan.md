---
title: Plan - Fix: Era11 Phase3 Evidence And Stdio Bench
ticket: local://CGK:CGK-Plan-Era11-Phase3-Evidence-And-Stdio-Bench-2026-12
status: planned
priority: high
state: 
due: 
appetite: S
version: 10.3.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era11-Phase3-Evidence-And-Stdio-Bench-2026-12
agent: Codex
---
# Era11 Phase3 Evidence And Stdio Bench

## Summary

Eliminate the final two P0 blockers of Era 11 Milestone 1: scope evidence receipt snapshots by session and candidate ID (`P0-04`) so same-range symbols never collide or corrupt deltas, and update `benchmarks/stdio-bench.ts` to accept expected `isError: true` responses on `exit=1` fixtures without weakening runtime `isError` semantics. Promote Era 11 Milestone 1 to `## Recently Shipped` and Milestone 2 to `## Active Milestone`.

## Context

Era 11 Milestone 1 Phase 3 (`v10.3.0`) closes the remaining P0 blockers from `deep_health_audit_v10.md` (`P0-04`) and the CI benchmark failure on `main` (`benchmarks/stdio-bench.ts:59-75`).

## Open questions

None

## Acceptance criteria

- [ ] AC1: Evidence snapshots are keyed by session and candidate ID with a same-range multi-item regression test in both unit tests and `benchmarks/session-eval.mjs` (zero `Evidence base mismatch`); `benchmarks/stdio-bench.ts` passes preserving `CGK403` diagnostic recovery, `exit=1` `isError: true` semantics, >=60% failure-fixture savings, >=40% query savings, and `<900` schema tokens. Version bumped to `10.3.0`, Phase 3 checked off, M1 moved to `## Recently Shipped`, M2 promoted to `## Active Milestone` (`adw roadmap lint --strict` 0 warnings), typecheck + targeted tests + ratchet + stdio benchmark pass.

## Steps

- [ ] Fix P0-04 and stdio-bench.ts expected isError handling with regression tests, bump version to 10.3.0, promote M2 in roadmap, and verify (AC1)

## Risks

Changing `EvidenceReceipt` identity must preserve SQLite receipt continuity and existing tests; keep snapshot scoping strictly backward-compatible while preventing cross-candidate overwrites.

## Out of scope

Phases 4–9 (`v10.4`–`v10.9`).

## Notes

Aaron approved: "seed and /adw-loop with codex".

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
