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
reviewedBy: Codex
reviewVerdict: pass
reviewSession: /root/review
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: ee8abc125b33798c7e351c4674101a7459cea51cd3451bfe91689a71995988b8
---
# Era6 Phase 2 — Unified Policy Execution

## Summary

Apply `selectRetrievalPolicy` consistently across live lexical, hybrid, and graph-assisted search paths (`SymbolStore.searchSymbols` + `repoMap`) when `CONTEXTPLANE_RETRIEVAL_POLICY` is set or a policy is passed.

## Acceptance criteria

- [x] `SymbolStore.searchSymbols` and `repoMap` honor `selectRetrievalPolicy` (`lexical_tight`, `hybrid_balanced`, `graph_deep`) consistently. verified: Typecheck passed and 10 tests passed in retrieval-policy and search-eval, including live store and repoMap caps, semantic matches and call ranking. Both manifests at 5.2.0 and Phase 2 checked.
- [x] `test/retrieval-policy.test.ts` verifies live policy execution across lexical, hybrid, and graph paths. verified: Typecheck passed and 10 tests passed in retrieval-policy and search-eval, including live store and repoMap caps, semantic matches and call ranking. Both manifests at 5.2.0 and Phase 2 checked.
- [x] `package.json` & `package-lock.json` bumped to `5.2.0`, `docs/ROADMAP.md` Era 6 Phase 2 checked off, and `npm run typecheck; npx vitest run test/retrieval-policy.test.ts test/search-eval.test.ts` pass. verified: Typecheck passed and 10 tests passed in retrieval-policy and search-eval, including live store and repoMap caps, semantic matches and call ranking. Both manifests at 5.2.0 and Phase 2 checked.

## Steps

- [x] Wire `selectRetrievalPolicy` into `SymbolStore.searchSymbols` and `repoMap`.
- [x] Add live policy execution tests in `test/retrieval-policy.test.ts`, bump to `5.2.0`, check off Phase 2 in `docs/ROADMAP.md`, and verify. verified: Typecheck passed and 10 tests passed in retrieval-policy and search-eval, including live store and repoMap caps, semantic matches and call ranking. Both manifests at 5.2.0 and Phase 2 checked.

## Progress log

- 2026-12-13 21:26 UTC, Codex (handoff): Done: Implemented v5.2 live retrieval policies and graph ranking. Typecheck and 14 targeted tests passed.; Next: PR and merge pending authorization.; Open: none; Tree: 8 dirty file(s)
- 2026-12-13 21:26 UTC, Codex (review: pass): Independent review passed. Policy caps, semantic overrides and call-based ranking match the plan. Tests cover all policies and substring fallback. [reviewer: /root/review]
