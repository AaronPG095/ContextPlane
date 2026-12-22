---
title: Plan - Test: Era10 Phase5 Incremental Graph Invalidation
ticket: local://CGK:CGK-Plan-Era10-Phase5-Incremental-Graph-Invalidation-2026-12
status: planned
priority: medium
state: 
due: 
appetite: M
version: 9.4.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase5-Incremental-Graph-Invalidation-2026-12
agent: Codex
---
# Era10 Phase5 Incremental Graph Invalidation

## Summary

Verify incremental symbol graph invalidation in `src/store/symbols.ts` / `src/ast/indexer.ts` matches a clean rebuild identically across 100 deterministic edit, rename, and delete sequences, fixing any real drift uncovered.

## Context

Era 10 Milestone 2 Phase 5 (`v9.4.0`) validates that warm-start incremental indexing and selective dependency invalidation never leave stale symbols, edges, or references behind relative to a fresh full index.

## Open questions

None

## Acceptance criteria

- [ ] AC1: A deterministic differential test runs 100 edit/rename/delete sequences comparing incremental index state against a clean full rebuild (symbols, references, edges, and file sets) with 100% equality (any genuine invalidation bug found in `src/` is fixed). Version bumped to `9.4.0`, Phase 5 checked off in `docs/ROADMAP.md`, typecheck + targeted tests pass.

## Steps

- [ ] Add 100-sequence differential incremental vs clean rebuild test, fix any drift discovered in src/, bump version to 9.4.0, update roadmap, and verify (AC1)

## Risks

Stale reverse-dependency edges after renames/deletes could cause false or missing references; assert full normalized snapshot equality of symbols, references, and edges after sequences (not just file counts).

## Out of scope

Phases 6–10 (`v9.5`–`v10.0`).

## Notes

Aaron approved seeding Era 10 and running `/adw-loop` via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
