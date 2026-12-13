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

- [ ] `WorkingSetBus` in `src/store/working-set-bus.ts` shares `SessionDedupCache` handles and symbol edit leases across concurrent agent sessions.
- [ ] `test/working-set-bus.test.ts` verifies cross-session dedup handle sharing, lease conflict/release, and TTL expiry.
- [ ] `package.json` & `package-lock.json` bumped to `4.8.0`, `docs/ROADMAP.md` Phase 8 checked off, and `npm run typecheck; npx vitest run test/working-set-bus.test.ts test/session-dedup.test.ts` pass.

## Steps

- [ ] Implement `src/store/working-set-bus.ts` and wire into `src/workspace-session.ts` / `src/server.ts`.
- [ ] Add `test/working-set-bus.test.ts`, bump to `4.8.0`, check off Phase 8 in `docs/ROADMAP.md`, and verify.
