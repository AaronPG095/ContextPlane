---
title: Plan - Fix: Era11 Phase8 AST Telemetry Integration Drift
ticket: local://CGK:CGK-Plan-Era11-Phase8-AST-Telemetry-Integration-Drift-2026-12
status: planned
priority: medium
state: 
due: 
appetite: M
version: 10.8.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era11-Phase8-AST-Telemetry-Integration-Drift-2026-12
agent: Codex
---
# Era11 Phase8 AST Telemetry Integration Drift

## Summary

Resolve the remaining AST, watcher, telemetry, and integration-drift findings from `deep_health_audit_v10.md`: TS `scopedOnly` type refs (`P1-02`), `.gitignore` compiler (`P1-04`), deletion-only caller invalidation (`P1-05`), watch-mode `incrementalIndexing` (`P1-06`), POSIX backslash paths (`P1-07`), `session-state` ordering/types (`P2-07`), batch telemetry (`P2-08`), ledger provenance label (`P2-09`), markdown fence parsing (`P2-10`), and proxy collapse wiring/cleanup (`P2-11`).

## Context

Era 11 Milestone 3 Phase 8 (`v10.8.0`) clears the final batch of code-level P1 and P2 findings ahead of Phase 9 docs reconciliation and the fresh `gpt-6.3-astra` GREEN re-audit.

## Open questions

None

## Acceptance criteria

- [ ] AC1: All 10 findings (`P1-02`, `P1-04`–`P1-07`, `P2-07`–`P2-11`) are fixed with focused regression tests covering each failure mode; version bumped to `10.8.0`; Phase 8 checked off in `docs/ROADMAP.md`; source+test typecheck, targeted Vitest tests (including 100-seq differential rebuild test), and `adw roadmap lint --strict` pass.

## Steps

- [ ] Fix P1-02, P1-04..07, and P2-07..11 with regression tests, bump version to 10.8.0, update roadmap, and verify (AC1)

## Risks

Changes to AST binding/invalidation (`P1-02`, `P1-05`) and gitignore matching (`P1-04`) touch hot paths; run `test/incremental-invalidation-differential.test.ts` and existing AST/binding suites to confirm zero regressions.

## Out of scope

Phase 9 (`v10.9.0` docs reconciliation, full qualification, and fresh `gpt-6.3-astra` GREEN re-audit).

## Notes

Aaron approved: "seed and /adw-loop with codex".

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
