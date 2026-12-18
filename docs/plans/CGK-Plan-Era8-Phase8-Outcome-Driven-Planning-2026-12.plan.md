---
title: Plan - Feature: Era8 Phase8 Outcome Driven Planning
ticket: local://CGK:CGK-Plan-Era8-Phase8-Outcome-Driven-Planning-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 7.8.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era8-Phase8-Outcome-Driven-Planning-2026-12
agent: Codex
branch: feat/v7.8-outcome-driven-planning
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-18
reviewedBy: Codex
reviewVerdict: pass
reviewSession: /root/review
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 678a1ce29ed7a90cc8371cb8d1fafde8435d377e05df81b66535a7a8236c1567
---
# Era8 Phase8 Outcome Driven Planning

## Summary

Select retrieval policies deterministically. Require evaluated outcomes and roll back live regressions.

## Context

src/engine/context-engine.ts:69 assembles by task. src/retrieval/policy.ts:41 already monitors promotions. Preserve exact token packing in src/retrieval/planner.ts:10.

## Open questions

None

## Acceptance criteria

- [x] AC1: Evaluated promotion, regression rollback and deterministic fallback pass focused tests and typecheck at 7.8.0. verified(test): npm run typecheck passed, 26 focused retrieval tests and 47 related tests passed

## Steps

- [x] Wire policy selection into planning and assembly, test behavior and update package metadata and roadmap (AC1) verified(test): npm run typecheck passed, 26 focused retrieval tests and 47 related tests passed

## Risks

Prevent weak evidence from changing routing and verify fallback after regression.

## Out of scope

Persistent policy learning and release publication.

## Notes

Aaron approved: "Approved." "Proceed immediately with implementation and verification of Era 8 Phase 8 (v7.8) — Outcome-Driven Planning:"

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-18 09:56 UTC, Codex (handoff): Done: Implemented v7.8 and verified typecheck and 73 tests; Next: Commit changes once Git index writes are available; Open: none; Tree: 9 dirty file(s)
- 2026-12-18 09:56 UTC, Codex (review: pass): Both windows gate promotion independently. Task priorities and exact budgets preserved. Rollback and deterministic fallback covered. [reviewer: /root/review]
