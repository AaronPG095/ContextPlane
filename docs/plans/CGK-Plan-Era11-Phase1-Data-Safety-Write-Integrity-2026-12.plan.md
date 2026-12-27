---
title: Plan - Fix: Era11 Phase1 Data Safety Write Integrity
ticket: local://CGK:CGK-Plan-Era11-Phase1-Data-Safety-Write-Integrity-2026-12
status: in-progress
priority: high
state: 
due: 
appetite: M
version: 10.1.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era11-Phase1-Data-Safety-Write-Integrity-2026-12
agent: Codex
branch: fix/v10.1-data-safety-write-integrity
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-27
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-51c1a82e
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 50a1173493fe01f4ab554aa27920c903ed6874ab0623fe28889cdff7825fe8db
---
# Era11 Phase1 Data Safety Write Integrity

## Summary

Eliminate data-loss and unsafe-write defects identified in the v10.0.0 deep audit: unsafe cache pruning (`P0-01`), editable SCIP-only occurrence spans (`P0-02`), Go multi-var bogus comma symbol & shared spans (`P1-01`), ambiguous unqualified `edit_symbol` resolution (`P1-03`), and symlink-following reads/telemetry baselines (`P1-08`).

## Context

Era 11 Milestone 1 Phase 1 (`v10.1.0`) addresses the highest-risk data safety and source integrity findings from `deep_health_audit_v10.md` at `81597be`.

## Open questions

None

## Acceptance criteria

- [x] AC1: `stats --prune` inspects candidates read-only, requires an app ownership marker, protects persistent coordination/index/receipt state, registers CLI workspace identity, and preserves locked DBs (tested specifically); SCIP-only spans carry separate provenance and are rejected by `edit_symbol`; Go multi-var declarations emit only real identifiers without destructive overlapping spans; unqualified ambiguous symbol edits are rejected; ordinary reads/telemetry enforce regular-file & canonical containment checks against symlinks. Version bumped to `10.1.0`, Phase 1 checked off in `docs/ROADMAP.md`, typecheck + targeted tests pass. verified: Typecheck, build, 68 targeted Vitest tests and strict roadmap lint passed for v10.1.0

## Steps

- [x] Fix P0-01, P0-02, P1-01, P1-03, and P1-08 with regression tests, bump version to 10.1.0, update roadmap, and verify (AC1)

## Risks

Changing `stats --prune` ownership checks or `edit_symbol` ambiguity checks could affect legacy DBs or existing tests; migrate/guard cleanly and test both legitimate and rejected paths.

## Out of scope

Phase 2–9 (`v10.2`–`v10.9`).

## Notes

Aaron approved: "seed and /adw-loop with codex".

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-27 10:13 UTC, Gemini (review: pass): Independent read-only review passed: P0-01 read-only cache pruning with app ID & locked DB survival, P0-02 SCIP provenance rejection, P1-01 Go multi-var & shared span rejection, P1-03 ambiguous edit rejection, P1-08 symlink containment; 68/68 tests, typecheck, build, strict roadmap lint passed [reviewer: subagent-51c1a82e]
