---
title: Plan - Feature: Era4 Graph-Assisted Search Comparison (v3.5)
ticket: local://CGK:CGK-Plan-Era4-Graph-Assisted-Search-2026-12
status: in-progress
version: 3.5
impact: minor
blueprint: docs/architecture/CGK-Blueprint-Era4-Context-Retrieval.md
devTicketKey: CGK:CGK-Plan-Era4-Graph-Assisted-Search-2026-12
agent: Gemini
branch: feat/v3.5-graph-assisted-search
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era4 Graph-Assisted Search Comparison

## Summary

Compare lexical, hybrid (`CONTEXTPLANE_SEMANTIC=1`), and optional graph-assisted (`CONTEXTPLANE_GRAPH_SEARCH=1`) search on the versioned held-out fixtures in `benchmarks/search-eval.mjs` and `test/search-eval.test.ts`.

## Acceptance criteria

- [x] Optional `CONTEXTPLANE_GRAPH_SEARCH=1` graph-assisted ranking boost implemented in `SymbolStore.searchSymbols`, keeping default mode unchanged.
- [x] `benchmarks/search-eval.mjs` compares lexical, hybrid, and graph-assisted modes on held-out tasks.
- [x] `test/search-eval.test.ts` verifies graph-assisted search and held-out comparison.
- [x] `package.json` & `package-lock.json` bumped to `3.5.0`, `docs/ROADMAP.md` Phase 5 checked off, and `npm run typecheck; npx vitest run test/search-eval.test.ts` pass.

## Steps

- [x] Add `CONTEXTPLANE_GRAPH_SEARCH=1` graph-assisted boost in `SymbolStore.searchSymbols`.
- [x] Extend `benchmarks/search-eval.mjs` and `test/search-eval.test.ts` to compare lexical, hybrid, and graph-assisted modes.
- [x] Bump to `3.5.0`, check off Phase 5 in `docs/ROADMAP.md`, and run typecheck, tests, and `npm run bench:search`.
