---
title: Plan - Feature: Era5 Phase 7 Demand-Driven Query Memoization (v4.7)
ticket: local://CGK:CGK-Plan-Era5-Phase7-Query-Memoization-2026-12
status: in-progress
version: 4.7
impact: minor
devTicketKey: CGK:CGK-Plan-Era5-Phase7-Query-Memoization-2026-12
agent: Codex
branch: feat/v4.7-query-memoization
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era5 Phase 7 — Demand-Driven Query Memoization

## Summary

Implement a Salsa-inspired dependency-tracked query memoization cache (`src/store/query-memo.ts`) for `getImpact` and `assembleEvidenceSet` keyed by `SymbolStore` generation and target inputs, so repeat queries return immediately and invalidate automatically on any edit/index generation bump.

## Acceptance criteria

- [x] `QueryMemoCache` in `src/store/query-memo.ts` memoizes `getImpact` / `assembleEvidenceSet` results keyed by `SymbolStore.getGeneration()` and target parameters. verified(inspect): Generation-scoped FIFO caches wired into getImpact and assembleEvidenceSet
- [ ] `test/query-memo.test.ts` verifies cache hit on repeat queries and automatic invalidation on generation bump.
- [ ] `package.json` & `package-lock.json` bumped to `4.7.0`, `docs/ROADMAP.md` Phase 7 checked off, and `npm run typecheck; npx vitest run test/query-memo.test.ts test/nav-tools.test.ts` pass.

## Steps

- [x] Implement `src/store/query-memo.ts` and wire into `assembleEvidenceSet`. verified(inspect): Generation-scoped FIFO caches wired into getImpact and assembleEvidenceSet
- [ ] Add `test/query-memo.test.ts`, bump to `4.7.0`, check off Phase 7 in `docs/ROADMAP.md`, and verify.
