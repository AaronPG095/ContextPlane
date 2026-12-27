---
title: Plan - Perf: Era11 Phase7 Indexing DB Session Perf
ticket: local://CGK:CGK-Plan-Era11-Phase7-Indexing-DB-Session-Perf-2026-12
status: planned
priority: medium
state: 
due: 
appetite: M
version: 10.7.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era11-Phase7-Indexing-DB-Session-Perf-2026-12
agent: Codex
---
# Era11 Phase7 Indexing DB Session Perf

## Summary

Resolve indexing, database, memory, and session performance defects from `deep_health_audit_v10.md`: batch N+1 temporal queries (`P2-01`), fix `artifact_lines`/`symbols(parent_id)` indexes (`P2-02`), scope single-file rebinding (`P2-03`), lazily initialize semantic FTS (`P2-04`), bound `artifactOwners`/`knownWorkspaces` (`P1-20`), bound session evidence snapshot retention (`P2-05`), and amortize/index lease expiry cleanup (`P2-06`).

## Context

Era 11 Milestone 3 Phase 7 (`v10.7.0`) reduces per-query SQLite overhead, eliminates unbounded daemon/session state growth, and keeps lexical workspaces fast while preserving all differential and scaling invariants.

## Open questions

None

## Acceptance criteria

- [ ] AC1: `P2-01` batches temporal/memory queries per response; `P2-02` drops redundant `artifact_lines` index and adds `symbols(parent_id)`; `P2-03` scopes single-file rebinding/call sync without failing the 100-sequence differential rebuild test; `P2-04` lazily initializes semantic FTS when hybrid is enabled; `P1-20` bounds `artifactOwners` & `knownWorkspaces` and avoids reopening all historical DBs on misses; `P2-05` bounds session receipt/snapshot retention; `P2-06` amortizes/indexes expired lease cleanup including periodic DB row retirement. Version bumped to `10.7.0`, Phase 7 checked off in `docs/ROADMAP.md`, typecheck (src + tests) + targeted Vitest tests pass.

## Steps

- [ ] Fix P1-20 and P2-01 through P2-06 with regression tests, bump version to 10.7.0, update roadmap, and verify (AC1)

## Risks

Scoping single-file rebinding (`P2-03`) or lazy semantic init (`P2-04`) could miss cross-file edges or stale backfill; keep `test/incremental-invalidation-differential.test.ts` and `benchmarks/semantic-probe.mjs` green.

## Out of scope

Phases 8–9 (`v10.8`–`v10.9`).

## Notes

Aaron approved: "seed and /adw-loop with codex".

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
