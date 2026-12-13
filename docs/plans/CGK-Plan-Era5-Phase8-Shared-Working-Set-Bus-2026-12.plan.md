---
title: Plan - Feature: Era5 Phase 8 Cross-Agent Shared Working-Set Bus (v4.8)
ticket: local://CGK:CGK-Plan-Era5-Phase8-Shared-Working-Set-Bus-2026-12
status: in-progress
version: 4.8
impact: minor
devTicketKey: CGK:CGK-Plan-Era5-Phase8-Shared-Working-Set-Bus-2026-12
agent: Codex
branch: feat/v4.8-shared-working-set-bus
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era5 Phase 8 — Cross-Agent Shared Working-Set Bus

## Summary

Implement `src/store/working-set-bus.ts` (`WorkingSetBus`) to share `SessionDedupCache` handles and symbol edit leases (acquire/release/TTL expiry) across concurrent agent sessions on the same workspace.

## Acceptance criteria

- [x] `WorkingSetBus` in `src/store/working-set-bus.ts` shares `SessionDedupCache` handles and symbol edit leases across concurrent agent sessions. verified: npm run typecheck passed and Vitest passed 8/8 in working-set-bus and session-dedup. Both manifests are 4.8.0 and Phase 8 is checked.
- [x] `test/working-set-bus.test.ts` verifies cross-session dedup handle sharing, lease conflict/release, and TTL expiry. verified: npm run typecheck passed and Vitest passed 8/8 in working-set-bus and session-dedup. Both manifests are 4.8.0 and Phase 8 is checked.
- [x] `package.json` & `package-lock.json` bumped to `4.8.0`, `docs/ROADMAP.md` Phase 8 checked off, and `npm run typecheck; npx vitest run test/working-set-bus.test.ts test/session-dedup.test.ts` pass. verified: npm run typecheck passed and Vitest passed 8/8 in working-set-bus and session-dedup. Both manifests are 4.8.0 and Phase 8 is checked.

## Steps

- [x] Implement `src/store/working-set-bus.ts` and wire into `src/workspace-session.ts` / `src/server.ts`.
- [x] Add `test/working-set-bus.test.ts`, bump to `4.8.0`, check off Phase 8 in `docs/ROADMAP.md`, and verify. verified: npm run typecheck passed and Vitest passed 8/8 in working-set-bus and session-dedup. Both manifests are 4.8.0 and Phase 8 is checked.

## Progress log

- 2026-12-13 20:54 UTC, Codex (handoff): Done: Phase 8 implemented. Typecheck, 8 focused tests and two-client MCP map sharing and expansion passed.; Next: Stage all changes including both new files and commit once Git index writes are allowed.; Open: none; Tree: 10 dirty file(s)
