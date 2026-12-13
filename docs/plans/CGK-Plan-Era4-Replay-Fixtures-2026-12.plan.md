---
title: Plan - Feature: Era4 Replay Fixtures for TokenHUD, ADW & Router (v3.9)
ticket: local://CGK:CGK-Plan-Era4-Replay-Fixtures-2026-12
status: in-progress
version: 3.9
impact: minor
blueprint: docs/architecture/CGK-Blueprint-Era4-Context-Retrieval.md
devTicketKey: CGK:CGK-Plan-Era4-Replay-Fixtures-2026-12
agent: Gemini
branch: feat/v3.9-replay-fixtures
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era4 Replay Fixtures

## Summary

Publish versioned local-contract replay fixtures (`benchmarks/replay-fixtures-v1.json`) for `tokenhud`, `adw`, and `router` consumers, validated by `test/replay-fixtures.test.ts`.

## Acceptance criteria

- [x] `benchmarks/replay-fixtures-v1.json` defines valid local-contract replay fixtures for `tokenhud`, `adw`, and `router`.
- [x] `test/replay-fixtures.test.ts` validates schema and contract invariants for all 3 consumers.
- [x] `package.json` & `package-lock.json` bumped to `3.9.0`, `docs/ROADMAP.md` Phase 9 checked off, and `npm run typecheck; npx vitest run test/replay-fixtures.test.ts` pass.

## Steps

- [x] Create `benchmarks/replay-fixtures-v1.json`.
- [x] Add `test/replay-fixtures.test.ts`, bump to `3.9.0`, check off Phase 9 in `docs/ROADMAP.md`, and verify.
