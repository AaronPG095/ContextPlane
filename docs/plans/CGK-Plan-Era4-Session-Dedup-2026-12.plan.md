---
title: Plan - Feature: Era4 Opt-In Session Deduplication (v3.8)
ticket: local://CGK:CGK-Plan-Era4-Session-Dedup-2026-12
status: in-progress
version: 3.8
impact: minor
blueprint: docs/architecture/CGK-Blueprint-Era4-Context-Retrieval.md
devTicketKey: CGK:CGK-Plan-Era4-Session-Dedup-2026-12
agent: Gemini
branch: feat/v3.8-session-dedup
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era4 Opt-In Session Deduplication

## Summary

Implement `src/store/session-dedup.ts` (`SessionDedupCache`) to offer opt-in session deduplication using SHA-256 content hashes and recoverable `dedup:<hash>` handles.

## Acceptance criteria

- [x] `SessionDedupCache` tracks delivered content hashes per session, returns compact recoverable handles on repeat identical payloads, and supports exact `recover(handle)`.
- [x] `test/session-dedup.test.ts` verifies first delivery, repeat deduplication, exact recovery, and distinct payload non-collision.
- [x] `package.json` & `package-lock.json` bumped to `3.8.0`, `docs/ROADMAP.md` Phase 8 checked off, and `npm run typecheck; npx vitest run test/session-dedup.test.ts` pass.

## Steps

- [x] Implement `src/store/session-dedup.ts`.
- [x] Add `test/session-dedup.test.ts`, bump to `3.8.0`, check off Phase 8 in `docs/ROADMAP.md`, and verify.
