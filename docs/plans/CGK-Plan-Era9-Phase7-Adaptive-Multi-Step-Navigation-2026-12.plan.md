---
title: Plan - Feature: Era9 Phase7 Adaptive Multi-Step Navigation
ticket: local://CGK:CGK-Plan-Era9-Phase7-Adaptive-Multi-Step-Navigation-2026-12
status: planned
priority: medium
state: 
due: 
appetite: M
version: 8.7.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era9-Phase7-Adaptive-Multi-Step-Navigation-2026-12
agent: Codex
---
# Era9 Phase7 Adaptive Multi-Step Navigation

## Summary

Add adaptive multi-step navigation strategy selection using task intent, retrieval confidence, and remaining token budget so agents reach relevant code in fewer MCP round trips without sacrificing accuracy or exceeding budgets.

## Context

Era 9 Milestone 2 Phase 7 (`v8.7.0`) builds on bounded hybrid retrieval (`v8.5`) and structural evidence compression (`v8.6`). The existing navigation/routing helpers under `src/` can expose a deterministic strategy selector that chooses direct read, outline-then-symbol, reference expansion, or bounded search based on intent, confidence, and remaining budget.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Deterministic adaptive navigation selector chooses strategies from intent, confidence, and remaining budget, reducing MCP round trips by >= 30% on a multi-step navigation fixture while respecting budget caps. Typecheck, targeted Vitest tests, version bump (8.7.0), and roadmap checkbox pass.

## Steps

- [ ] Implement adaptive navigation module, integrate with routing/navigation surface, add tests, bump version to 8.7.0, update roadmap, and verify (AC1)

## Risks

Misclassification or over-aggressive expansion could waste tokens or skip relevant symbols; enforce explicit budget caps, safe fallback to compact outline/search on low confidence, and deterministic unit tests.

## Out of scope

Cross-repo federation (`v8.8`), multi-agent working sets (`v8.9`), and default rollout (`v9.0`).

## Notes

Aaron approved looping through all remaining roadmap work via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
