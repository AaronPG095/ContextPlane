---
title: Plan - Feature: Era6 Phase 2 Unified Policy Execution (v5.2)
ticket: local://CGK:CGK-Plan-Era6-Phase2-Unified-Policy-2026-12
status: in-progress
version: 5.2
impact: minor
devTicketKey: CGK:CGK-Plan-Era6-Phase2-Unified-Policy-2026-12
agent: Codex
branch: feat/v5.2-unified-policy-execution
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era6 Phase 2 — Unified Policy Execution

## Summary

Apply `selectRetrievalPolicy` consistently across live lexical, hybrid, and graph-assisted search paths (`SymbolStore.searchSymbols` + `repoMap`) when `CONTEXTPLANE_RETRIEVAL_POLICY` is set or a policy is passed.

## Acceptance criteria

- [ ] `SymbolStore.searchSymbols` and `repoMap` honor `selectRetrievalPolicy` (`lexical_tight`, `hybrid_balanced`, `graph_deep`) consistently.
- [ ] `test/retrieval-policy.test.ts` verifies live policy execution across lexical, hybrid, and graph paths.
- [ ] `package.json` & `package-lock.json` bumped to `5.2.0`, `docs/ROADMAP.md` Era 6 Phase 2 checked off, and `npm run typecheck; npx vitest run test/retrieval-policy.test.ts test/search-eval.test.ts` pass.

## Steps

- [ ] Wire `selectRetrievalPolicy` into `SymbolStore.searchSymbols` and `repoMap`.
- [ ] Add live policy execution tests in `test/retrieval-policy.test.ts`, bump to `5.2.0`, check off Phase 2 in `docs/ROADMAP.md`, and verify.
