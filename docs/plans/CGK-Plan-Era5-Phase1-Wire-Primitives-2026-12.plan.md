---
title: Plan - Feature: Era5 Phase 1 Seed Roadmap & Wire Primitives (v4.1)
ticket: local://CGK:CGK-Plan-Era5-Phase1-Wire-Primitives-2026-12
status: in-progress
version: 4.1
impact: minor
devTicketKey: CGK:CGK-Plan-Era5-Phase1-Wire-Primitives-2026-12
agent: Gemini
branch: feat/v4.1-wire-era4-primitives
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era5 Phase 1 — Seed Roadmap & Wire Primitives

## Summary

Seed the 3-milestone, 9-phase Era 5 (`v4.1` → `v5.0`) roadmap into `docs/ROADMAP.md` and wire Era 4 primitives (`assembleEvidenceSet`, `SessionDedupCache`, `selectRetrievalPolicy`) live into `src/cli.ts`, `src/server.ts`, and `src/tools/repo-map.ts`.

## Acceptance criteria

- [x] Era 5 (`v4.1` → `v5.0`) added to `docs/ROADMAP.md` with Phase 1 checked off.
- [x] `contextplane evidence <file> <symbol>` wired in `src/cli.ts`.
- [x] `SessionDedupCache` wired into `src/server.ts` when `CONTEXTPLANE_SESSION_DEDUP=1`.
- [x] `selectRetrievalPolicy` wired into `src/tools/repo-map.ts` when `CONTEXTPLANE_RETRIEVAL_POLICY` is set.
- [x] `package.json` & `package-lock.json` bumped to `4.1.0` and `npm run typecheck; npx vitest run test/evidence-set.test.ts test/session-dedup.test.ts test/retrieval-policy.test.ts test/nav-tools.test.ts` pass.

## Steps

- [x] Add Era 5 (`v4.1` → `v5.0`) to `docs/ROADMAP.md`.
- [x] Wire `assembleEvidenceSet`, `SessionDedupCache`, and `selectRetrievalPolicy`.
- [x] Bump to `4.1.0` and verify typecheck + tests.
