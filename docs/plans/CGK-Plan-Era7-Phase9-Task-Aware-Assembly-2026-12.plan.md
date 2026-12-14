---
title: Plan - Feature: Era7 Phase9 Task Aware Assembly
ticket: local://CGK:CGK-Plan-Era7-Phase9-Task-Aware-Assembly-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 6.9.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era7-Phase9-Task-Aware-Assembly-2026-12
agent: Codex
branch: feat/v6.9-task-aware-assembly
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-14
---
# Era7 Phase9 Task Aware Assembly

## Summary

Prioritize whole context items by task. Count each selected text exactly.

## Context

Use src/budget/token-counter.ts and stable packing in src/retrieval/planner.ts.

## Open questions

None

## Acceptance criteria

- [x] AC1: All four tasks honor priority and token limits. Focused tests and typecheck pass with Phase 9 checked and manifests at 6.9.0. verified(test): Typecheck passed, 40/40 focused tests passed, all three version entries are 6.9.0 and Phase 9 is checked.

## Steps

- [x] Implement allocator and tests, update metadata and verify (AC1) verified(test): Typecheck passed, 40/40 focused tests passed, all three version entries are 6.9.0 and Phase 9 is checked.

## Risks

Check oversized items, ties and invalid budgets.

## Out of scope

Publishing or changing policy scores.

## Notes

Aaron approved "Approved. Skip 'adw prime'. Do NOT run 'adw resume'. Proceed immediately with implementation and verification of Era 7 Phase 9 (v6.9) — Task-Aware Assembly:"

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
