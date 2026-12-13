---
title: Plan - Feature: Era6 Phase 3 Evidence Continuity (v5.3)
ticket: local://CGK:CGK-Plan-Era6-Phase3-Evidence-Continuity-2026-12
status: in-progress
version: 5.3
impact: minor
devTicketKey: CGK:CGK-Plan-Era6-Phase3-Evidence-Continuity-2026-12
agent: Codex
branch: feat/v5.3-evidence-continuity
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era6 Phase 3 — Evidence Continuity

## Summary

Add agent-scoped delivery receipts and revision-aware handles to `SessionDedupCache` and `WorkingSetBus` so two agents independently receive and recover exact evidence across revisions.

## Acceptance criteria

- [ ] `SessionDedupCache` / `WorkingSetBus` support agent-scoped delivery receipts and revision-aware handles.
- [ ] `test/working-set-bus.test.ts` and `test/session-dedup.test.ts` verify two-agent independent delivery and recovery.
- [ ] `package.json` & `package-lock.json` bumped to `5.3.0`, `docs/ROADMAP.md` Era 6 Phase 3 checked off, and `npm run typecheck; npx vitest run test/working-set-bus.test.ts test/session-dedup.test.ts` pass.

## Steps

- [ ] Add agent-scoped delivery receipts and revision-aware handles to `src/store/session-dedup.ts` and `src/store/working-set-bus.ts`.
- [ ] Add two-agent continuity tests, bump to `5.3.0`, check off Phase 3 in `docs/ROADMAP.md`, and verify.
