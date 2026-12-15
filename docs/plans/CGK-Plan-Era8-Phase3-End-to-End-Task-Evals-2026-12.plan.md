---
title: Plan - Feature: Era8 Phase3 End-to-End Task Evals
ticket: local://CGK:CGK-Plan-Era8-Phase3-End-to-End-Task-Evals-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 7.3.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era8-Phase3-End-to-End-Task-Evals-2026-12
agent: Codex
branch: feat/v7.3-e2e-task-evals
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-15
reviewedBy: Codex
reviewVerdict: pass
reviewSession: /root/review
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 2606b8e26999bc20d26cd202a6ecdf5f27e142e6c151a102d684820cc0fb733b
---
# Era8 Phase3 End-to-End Task Evals

## Summary

Measure exact end-to-end context cost across the four task fixtures. Report total tokens per successful task.

## Context

benchmarks/task-eval.mjs:21 counts response text only. test/task-eval.test.ts:9 pins the old response costs.

## Open questions

None

## Acceptance criteria

- [x] AC1: Four categories report exact discovery, arguments, responses and recovery plus aggregate cost per success, covered by tests. Both manifests and the roadmap reflect v7.3. verified(test): Typecheck and focused Vitest passed. eval:tasks 4/4 successful, 3501 tokens, 875.25 per success, edit recovery 45.

## Steps

- [x] Extend task evaluation and tests, update release metadata and run typecheck, focused Vitest and eval:tasks (AC1) verified(test): Typecheck and focused Vitest passed. eval:tasks 4/4 successful, 3501 tokens, 875.25 per success, edit recovery 45.

## Risks

Double charging recovery could skew results. Verify each component independently.

## Out of scope

Live model calls and changes to runtime tools.

## Notes

> Approved. Skip 'adw prime'. Do NOT run 'adw resume'. Proceed immediately with implementation and verification of Era 8 Phase 3 (v7.3) — End-to-End Task Evals:

## Progress log
- 2026-12-15 15:49 UTC, Codex (handoff): Done: Implemented and verified v7.3 task costs, tests, manifests and roadmap. Independent review passed.; Next: Commit plan and changes when Git index writes are available. No merge authorization.; Open: none; Tree: 6 dirty file(s)
- 2026-12-15 15:49 UTC, Codex (review: pass): Four fixtures, recovery costs, release metadata and evidence match the plan. Cold catalog and simulated payloads. Test covers full success only. [reviewer: /root/review]
