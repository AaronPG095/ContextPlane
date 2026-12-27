---
title: Plan - Fix: Era11 Phase8 AST Telemetry Integration Drift
ticket: local://CGK:CGK-Plan-Era11-Phase8-AST-Telemetry-Integration-Drift-2026-12
status: in-progress
priority: medium
state: 
due: 
appetite: M
version: 10.8.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era11-Phase8-AST-Telemetry-Integration-Drift-2026-12
agent: Codex
branch: fix/v10.8-ast-telemetry-integration-drift
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-27
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-885273f1
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 5a9097a7de4a20fe1b38d322e8ec7575eb6aab84fca777c3b926a138ce9adaed
---
# Era11 Phase8 AST Telemetry Integration Drift

## Summary

Resolve the remaining AST, watcher, telemetry, and integration-drift findings from `deep_health_audit_v10.md`: TS `scopedOnly` type refs (`P1-02`), `.gitignore` compiler (`P1-04`), deletion-only caller invalidation (`P1-05`), watch-mode `incrementalIndexing` (`P1-06`), POSIX backslash paths (`P1-07`), `session-state` ordering/types (`P2-07`), batch telemetry (`P2-08`), ledger provenance label (`P2-09`), markdown fence parsing (`P2-10`), and proxy collapse wiring/cleanup (`P2-11`).

## Context

Era 11 Milestone 3 Phase 8 (`v10.8.0`) clears the final batch of code-level P1 and P2 findings ahead of Phase 9 docs reconciliation and the fresh `gpt-6.3-astra` GREEN re-audit.

## Open questions

None

## Acceptance criteria

- [x] AC1: All 10 findings (`P1-02`, `P1-04`–`P1-07`, `P2-07`–`P2-11`) are fixed with focused regression tests covering each failure mode; version bumped to `10.8.0`; Phase 8 checked off in `docs/ROADMAP.md`; source+test typecheck, targeted Vitest tests (including 100-seq differential rebuild test), and `adw roadmap lint --strict` pass. verified: v10.8.0 typecheck and strict roadmap lint passed. 14 targeted suites, 80 passed including 100-sequence rebuild, 1 POSIX-only test skipped on Windows.

## Steps

- [x] Fix P1-02, P1-04..07, and P2-07..11 with regression tests, bump version to 10.8.0, update roadmap, and verify (AC1) verified: v10.8.0 typecheck and strict roadmap lint passed. 14 targeted suites, 80 passed including 100-sequence rebuild, 1 POSIX-only test skipped on Windows.

## Risks

Changes to AST binding/invalidation (`P1-02`, `P1-05`) and gitignore matching (`P1-04`) touch hot paths; run `test/incremental-invalidation-differential.test.ts` and existing AST/binding suites to confirm zero regressions.

## Out of scope

Phase 9 (`v10.9.0` docs reconciliation, full qualification, and fresh `gpt-6.3-astra` GREEN re-audit).

## Notes

Aaron approved: "seed and /adw-loop with codex".

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-27 16:39 UTC, Codex (handoff): Done: Implemented v10.8.0 and ticked AC1 and step. Typecheck, strict roadmap lint and 14 targeted suites passed.; Next: Host shell handles independent review and Git.; Open: POSIX filename test skipped on Windows.; Tree: 27 dirty file(s)
- 2026-12-27 16:41 UTC, Gemini (review: pass): Independent read-only review passed: P1-02, P1-04..07, P2-07..11 all verified (TS type alias refs, gitignore, deletion-only invalidation, watch incrementalIndexing, POSIX backslash paths, session-state ordering, batch telemetry, ledger provenance, markdown fences, opt-in --collapse-tools proxy); src+test typecheck, 14 targeted suites, strict roadmap lint passed [reviewer: subagent-885273f1]
