---
title: Plan - Feature: Era7 Phase8 Adaptive Retrieval Planner
ticket: local://CGK:CGK-Plan-Era7-Phase8-Adaptive-Retrieval-Planner-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 6.8.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era7-Phase8-Adaptive-Retrieval-Planner-2026-12
agent: Codex
branch: feat/v6.8-adaptive-planner
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-14
---
# Era7 Phase8 Adaptive Retrieval Planner

## Summary

Rank retrieval candidates using policy outcomes. Pack whole candidates within a token budget.

## Context

src/retrieval/policy.ts scores success discounted by token cost. Share that calculation.

## Open questions

None

## Acceptance criteria

- [x] AC1: Outcome scores drive selection within budget with deterministic fallback. Typecheck and both focused suites pass with 6.8.0 metadata and Phase 8 checked. verified(test): Typecheck passed and 23/23 focused tests passed across planner and policy. Both manifests are 6.8.0 and Phase 8 is checked.

## Steps

- [x] Implement planRetrieval and tests, update manifests and roadmap, and run focused verification (AC1) verified(test): Typecheck passed and 23/23 focused tests passed across planner and policy. Both manifests are 6.8.0 and Phase 8 is checked.

## Risks

Reject invalid costs and test budget boundaries.

## Out of scope

Change active policy promotion or deploy a release.

## Notes

Approval quote "Approved." for Era 7 Phase 8 (v6.8), skipping prime and resume.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
