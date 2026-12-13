---
title: Plan - Feature: Era4 Offline Retrieval Policy Replay (v4.0)
ticket: local://CGK:CGK-Plan-Era4-Retrieval-Policy-Replay-2026-12
status: in-progress
version: 4.0
impact: minor
blueprint: docs/architecture/CGK-Blueprint-Era4-Context-Retrieval.md
devTicketKey: CGK:CGK-Plan-Era4-Retrieval-Policy-Replay-2026-12
agent: Gemini
branch: feat/v4.0-retrieval-policy-replay
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era4 Offline Retrieval Policy Replay

## Summary

Implement `src/tools/retrieval-policy.ts` with 3 fixed retrieval policies (`lexical_tight`, `hybrid_balanced`, `graph_deep`) and `selectRetrievalPolicy(taskType, budgetChars)`, plus `benchmarks/policy-replay.mjs` (`npm run bench:policy`) and `test/retrieval-policy.test.ts`.

## Acceptance criteria

- [x] `src/tools/retrieval-policy.ts` defines `lexical_tight`, `hybrid_balanced`, and `graph_deep` with deterministic selection by task type and budget.
- [x] `benchmarks/policy-replay.mjs` (`npm run bench:policy`) replays `benchmarks/search-eval-v1.json` across all 3 policies.
- [x] `test/retrieval-policy.test.ts` verifies policy selection and offline replay.
- [x] `package.json` & `package-lock.json` bumped to `4.0.0`, `docs/ROADMAP.md` Phase 10 checked off, and `npm run typecheck; npx vitest run test/retrieval-policy.test.ts; npm run bench:policy` pass.

## Steps

- [x] Implement `src/tools/retrieval-policy.ts`.
- [x] Implement `benchmarks/policy-replay.mjs` and `"bench:policy"` in `package.json`.
- [x] Add `test/retrieval-policy.test.ts`, bump to `4.0.0`, check off Phase 10 in `docs/ROADMAP.md`, and verify.
