---
title: Plan - Feature: Era4 Search Eval Fixtures (v3.4)
ticket: local://CGK:CGK-Plan-Era4-Search-Eval-Fixtures-2026-12
status: in-progress
version: 3.4
impact: minor
blueprint: docs/architecture/CGK-Blueprint-Era4-Context-Retrieval.md
devTicketKey: CGK:CGK-Plan-Era4-Search-Eval-Fixtures-2026-12
agent: Gemini
branch: feat/v3.4-search-eval-fixtures
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era4 Search Eval Fixtures

## Summary

Add versioned search evaluation fixtures (`benchmarks/search-eval-v1.json`) with tuning and held-out splits, expected declarations, required evidence, and deliberate negative cases, plus `benchmarks/search-eval.mjs` (`npm run bench:search`) and `test/search-eval.test.ts`.

## Acceptance criteria

- [x] `benchmarks/search-eval-v1.json` defines versioned tuning + held-out search tasks with expected declarations and deliberate negative cases.
- [x] `benchmarks/search-eval.mjs` (`npm run bench:search`) evaluates lexical `SymbolStore.searchSymbols` on tuning & held-out splits.
- [x] `test/search-eval.test.ts` validates fixture schema, split separation, and negative-case precision.
- [x] `package.json` & `package-lock.json` bumped to `3.4.0`, `docs/ROADMAP.md` Phase 4 checked off, and `npm run typecheck; npx vitest run test/search-eval.test.ts` pass.

## Steps

- [x] Draft and save `benchmarks/search-eval-v1.json` using `llm-router`.
- [x] Implement `benchmarks/search-eval.mjs` and `"bench:search"` script in `package.json`.
- [x] Add `test/search-eval.test.ts`, bump to `3.4.0`, check off Phase 4 in `docs/ROADMAP.md`, and verify tests + benchmark.
