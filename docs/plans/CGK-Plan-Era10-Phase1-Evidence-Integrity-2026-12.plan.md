---
title: Plan - Fix: Era10 Phase1 Evidence Integrity
ticket: local://CGK:CGK-Plan-Era10-Phase1-Evidence-Integrity-2026-12
status: in-progress
priority: high
state: 
due: 
appetite: S
version: 9.0.1
impact: patch
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase1-Evidence-Integrity-2026-12
agent: Codex
branch: fix/v9.0.1-evidence-integrity
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-22
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-5872a5ca
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 115293a3b30addc29329d28d0ec4dc9e685551ae3a20c40d915eff1d35c6fd5f
---
# Era10 Phase1 Evidence Integrity

## Summary

Fix the P0 regression where `compressStructuralEvidence` in `src/tools/run-compact.ts` replaces literal file paths with `@p1;` references in delivered query/command summaries, breaking exact query reconstruction documented in `README.md`.

## Context

Era 10 Milestone 1 Phase 1 (`v9.0.1`) addresses the P0 finding from the `gpt-6.3-astra` `repo-health` audit at `e0f7e59`: repeated paths were replaced with `@p1;` dictionary tokens at delivery in `src/tools/run-compact.ts:191-195`, so callers expecting literal evidence (and exact reconstruction across repeated paths, truncation, and continuation) received opaque reference tokens.

## Open questions

None

## Acceptance criteria

- [x] AC1: Delivered `run_compact` output preserves exact lossless evidence reconstruction (either disabling lossy/opaque delivery substitution on `run_compact` or preserving exact literal paths/evidence so MCP, CLI, truncation, and continuation all reconstruct 100% accurately), regression test covers 30+ repeated-path matches, and typecheck + targeted Vitest tests pass. Version bumped to 9.0.1 and Phase 1 checked off in docs/ROADMAP.md. verified(test): npm.cmd run typecheck passed; targeted Vitest 48/48 passed (structural-evidence, tools, compress, telemetry-flow); exact literal reconstruction on both response surfaces, including oversized-line continuation, and >=35% lossless explicit compression

## Steps

- [x] Fix run-compact / structural-evidence delivery integrity, add regression tests, bump version to 9.0.1, update roadmap, and verify (AC1)

## Risks

Removing `@p1;` substitution from `run_compact` increases token size on highly repetitive outputs, while keeping it breaks literal path consumers unless explicitly opted in. Make exact literal delivery the safe default (or opt-in flag) and preserve `compressStructuralEvidence`/`expandStructuralEvidence` for explicit callers and tests.

## Out of scope

Live federation/working-set wiring (`v9.1`) and runtime adaptive defaults (`v9.2`).

## Notes

Aaron approved seeding Era 10 and running `/adw-loop` via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-22 17:29 UTC, Codex (handoff): Done: v9.0.1 literal evidence delivery restored; typecheck and all 48 targeted tests passed; AC1 and step ticked; Next: Host shell performs independent review and Git workflow; Open: none; Tree: 6 dirty file(s)
- 2026-12-22 17:30 UTC, Gemini (review: pass): Independent read-only review passed: literal evidence delivery restored across MCP/CLI/pagination, explicit compress/expand helpers remain lossless (70.33% reduction), 48/48 targeted tests and typecheck passed [reviewer: subagent-5872a5ca]
