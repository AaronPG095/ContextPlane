---
title: Plan - Feature: Era9 Phase7 Adaptive Multi-Step Navigation
ticket: local://CGK:CGK-Plan-Era9-Phase7-Adaptive-Multi-Step-Navigation-2026-12
status: in-progress
priority: medium
state: 
due: 
appetite: M
version: 8.7.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era9-Phase7-Adaptive-Multi-Step-Navigation-2026-12
agent: Codex
branch: feat/v8.7-adaptive-multistep-navigation
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-22
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-6cfedd1d
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: dd33ad35e10092b9493ed77395167df4cd516925a743a58fb534c2c91da320ab
---
# Era9 Phase7 Adaptive Multi-Step Navigation

## Summary

Add adaptive multi-step navigation strategy selection using task intent, retrieval confidence, and remaining token budget so agents reach relevant code in fewer MCP round trips without sacrificing accuracy or exceeding budgets.

## Context

Era 9 Milestone 2 Phase 7 (`v8.7.0`) builds on bounded hybrid retrieval (`v8.5`) and structural evidence compression (`v8.6`). The existing navigation/routing helpers under `src/` can expose a deterministic strategy selector that chooses direct read, outline-then-symbol, reference expansion, or bounded search based on intent, confidence, and remaining budget.

## Open questions

None

## Acceptance criteria

- [x] AC1: Deterministic adaptive navigation selector chooses strategies from intent, confidence, and remaining budget, reducing MCP round trips by >= 30% on a multi-step navigation fixture while respecting budget caps. Typecheck, targeted Vitest tests, version bump (8.7.0), and roadmap checkbox pass. verified(test): Typecheck and build passed; targeted Vitest 15/15 passed; actual MCP navigation fixture 4 to 1 calls (75% reduction); exact token budget and fallback tests passed; v8.7.0 and Phase 7 roadmap updated

## Steps

- [x] Implement adaptive navigation module, integrate with routing/navigation surface, add tests, bump version to 8.7.0, update roadmap, and verify (AC1) verified(test): Implemented and verified: typecheck/build passed, targeted Vitest 15/15, 75% fewer MCP round trips

## Risks

Misclassification or over-aggressive expansion could waste tokens or skip relevant symbols; enforce explicit budget caps, safe fallback to compact outline/search on low confidence, and deterministic unit tests.

## Out of scope

Cross-repo federation (`v8.8`), multi-agent working sets (`v8.9`), and default rollout (`v9.0`).

## Notes

Aaron approved looping through all remaining roadmap work via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-22 15:53 UTC, Codex (handoff): Done: Adaptive navigation v8.7.0 implemented; typecheck/build and 15 targeted tests passed; 75% fewer fixture MCP calls; all plan items ticked; Next: Host shell stages changes, performs independent review, and handles git/PR workflow; Open: none; Tree: 9 dirty file(s)
- 2026-12-22 15:54 UTC, Gemini (review: pass): Independent read-only review passed: deterministic strategy selection, budget caps, safe low-confidence fallback, batch-only gating; 28/28 tests and typecheck passed [reviewer: subagent-6cfedd1d]
