---
title: Plan - Feature: Era7 Phase1 Accounting Evaluation
ticket: local://CGK:CGK-Plan-Era7-Phase1-Accounting-Evaluation-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 6.1.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era7-Phase1-Accounting-Evaluation-2026-12
agent: Codex
branch: feat/v6.1-token-accounting
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-14
---
# Era7 Phase1 Accounting Evaluation

## Summary

Count task evidence with o200k_base and calibrate the character estimator against exact counts. Prepare v6.1.0.

## Context

benchmarks/task-eval.mjs:16 charges summary and recovery separately using the default encoding. src/store/telemetry.ts:125 estimates one token per four characters. Keep calibration offline.

## Open questions

None

## Acceptance criteria

- [x] AC1: Exact counts, calibration and recovery costs pass focused tests, typecheck and task evaluation. Both manifests and the roadmap reflect v6.1. verified(test): Typecheck passed, 4 focused tests passed, eval:tasks 4/4 with one recovery and 338 o200k_base tokens. Both manifests 6.1.0 and Phase 1 checked.

## Steps

- [x] Implement and test token accounting, integrate task evaluation, update release metadata and verify (AC1) verified(test): Typecheck passed, 4 focused tests passed, eval:tasks 4/4 with one recovery and 338 o200k_base tokens. Both manifests 6.1.0 and Phase 1 checked.

## Risks

Test encoding-specific text, empty input and retry charges to catch drift and division by zero.

## Out of scope

Changing runtime telemetry or publishing a release.

## Notes

Aaron approved “Approved. Skip 'adw prime'.” and requested implementation and verification of Era 7 Phase 1.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
