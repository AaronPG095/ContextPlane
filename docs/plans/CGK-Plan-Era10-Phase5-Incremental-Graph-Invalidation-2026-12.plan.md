---
title: Plan - Test: Era10 Phase5 Incremental Graph Invalidation
ticket: local://CGK:CGK-Plan-Era10-Phase5-Incremental-Graph-Invalidation-2026-12
status: in-progress
priority: medium
state: 
due: 
appetite: M
version: 9.4.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase5-Incremental-Graph-Invalidation-2026-12
agent: Codex
branch: feat/v9.4-incremental-graph-invalidation
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-22
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-fa7f33fa
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 6fbdcd1b32174879987e6a3cca13b753f57a174880bf02dcbf5783ee1c9ba959
---
# Era10 Phase5 Incremental Graph Invalidation

## Summary

Verify incremental symbol graph invalidation in `src/store/symbols.ts` / `src/ast/indexer.ts` matches a clean rebuild identically across 100 deterministic edit, rename, and delete sequences, fixing any real drift uncovered.

## Context

Era 10 Milestone 2 Phase 5 (`v9.4.0`) validates that warm-start incremental indexing and selective dependency invalidation never leave stale symbols, edges, or references behind relative to a fresh full index.

## Open questions

None

## Acceptance criteria

- [x] AC1: A deterministic differential test runs 100 edit/rename/delete sequences comparing incremental index state against a clean full rebuild (symbols, references, edges, and file sets) with 100% equality (any genuine invalidation bug found in `src/` is fixed). Version bumped to `9.4.0`, Phase 5 checked off in `docs/ROADMAP.md`, typecheck + targeted tests pass. verified(test): 100 seeded sequences, 400 incremental/clean snapshot comparisons; npm.cmd run typecheck passed; 46 targeted Vitest tests passed (8 files); v9.4.0 and roadmap updated

## Steps

- [x] Add 100-sequence differential incremental vs clean rebuild test, fix any drift discovered in src/, bump version to 9.4.0, update roadmap, and verify (AC1) verified(test): 100 seeded sequences, 400 incremental/clean snapshot comparisons; typecheck and all 46 targeted tests passed

## Risks

Stale reverse-dependency edges after renames/deletes could cause false or missing references; assert full normalized snapshot equality of symbols, references, and edges after sequences (not just file counts).

## Out of scope

Phases 6–10 (`v9.5`–`v10.0`).

## Notes

Aaron approved seeding Era 10 and running `/adw-loop` via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-22 18:18 UTC, Codex (handoff): Done: Implemented and verified v9.4.0: 100 sequences, 400 snapshot comparisons, typecheck and 46 targeted tests passed; no source drift; Next: Host shell independent review and Git/PR workflow; Open: none; Tree: 5 dirty file(s)
- 2026-12-22 18:19 UTC, Gemini (review: pass): Independent read-only review passed: 100 seeded edit/rename/delete sequences (400 comparisons) match clean rebuild exactly across files/symbols/refs/calls/edges; typecheck and 46/46 tests passed [reviewer: subagent-fa7f33fa]
