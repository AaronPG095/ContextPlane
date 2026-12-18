---
title: Plan - Feature: Era8 Phase7 Budget Aware Tooling
ticket: local://CGK:CGK-Plan-Era8-Phase7-Budget-Aware-Tooling-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 7.7.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era8-Phase7-Budget-Aware-Tooling-2026-12
agent: Codex
branch: feat/v7.7-budget-aware-tooling
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-18
reviewedBy: Codex
reviewVerdict: pass
reviewSession: /root/review
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 2748cae2ff20a3aeb0dac91526dcdc31368e698f08007c403c349cceacb83a03
---
# Era8 Phase7 Budget Aware Tooling

## Summary

Bound multi-step batch responses by call and session. Measure navigation calls for equivalent results.

## Context

src/tools/batch-query.ts:150 clips by character only. src/server.ts:491 supplies a session ID.

## Open questions

None

## Acceptance criteria

- [x] AC1: Enforce both token limits and verify at least 20% fewer navigation calls with tests and typecheck. verified(test): npm run typecheck passed and 6 targeted Vitest tests passed including concurrent 100/140 token caps and equivalent MCP map + outline in 1 vs 2 calls (50% fewer).

## Steps

- [x] Implement session accounting, test batch limits and reduction, and update release metadata (AC1) verified(test): npm run typecheck passed and 6 targeted Vitest tests passed including concurrent 100/140 token caps and equivalent MCP map + outline in 1 vs 2 calls (50% fewer).

## Risks

Count headers, notices and errors. Test exhaustion and session isolation.

## Out of scope

Changing editing tools or publishing a release.

## Notes

> Approved. Skip 'adw prime'. Do NOT run 'adw resume'. Proceed immediately with implementation and verification of Era 8 Phase 7 (v7.7) — Budget-Aware Tooling:

## Progress log

<!-- One line per session/review, added with ticket.mjs -->
- 2026-12-18 09:50 UTC, Codex (review: pass): Independent review passed. Complete response accounting, concurrency and exhaustion covered. Map and outline fixture saved 50% of MCP calls. [reviewer: /root/review]
- 2026-12-18 09:51 UTC, Codex (handoff): Done: Implemented and verified v7.7 batch budgets. Build, typecheck, 6 targeted tests and independent review passed.; Next: PR and merge pending separate authorization.; Open: none; Tree: 10 dirty file(s)
