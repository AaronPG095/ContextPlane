---
title: Plan - Feature: Era8 Phase1 Calibrated Token Accounting
ticket: local://CGK:CGK-Plan-Era8-Phase1-Calibrated-Token-Accounting-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 7.1.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era8-Phase1-Calibrated-Token-Accounting-2026-12
agent: Codex
branch: feat/v7.1-calibrated-accounting
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-15
reviewedBy: Codex
reviewVerdict: pass
reviewSession: root-review
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 92c8f88b6a5086b570dff0e605255b1b91780abb38fa848fc1be8e1ca5c53e2b
---
# Era8 Phase1 Calibrated Token Accounting

## Summary

Calibrate live telemetry against o200k_base. Preserve character measurements for existing consumers.

## Context

src/store/telemetry.ts:219 uses chars / 4. src/budget/token-counter.ts:10 measures separate responses. src/tools/measured-artifacts.ts:38 has delivered text before storage.

## Open questions

None

## Acceptance criteria

- [x] AC1: Live telemetry uses calibrated estimates with at most 5% held-out aggregate error. verified: Typecheck passed and 17 focused Vitest tests passed including held-out error <=5%, command capture and ranking. Manifests 7.1.0 and Phase 1 checked.
- [x] AC2: Both manifests report 7.1.0, roadmap Phase 1 is checked and requested checks pass. verified: Typecheck passed and 17 focused Vitest tests passed including held-out error <=5%, command capture and ranking. Manifests 7.1.0 and Phase 1 checked.

## Steps

- [x] Connect reference counts and estimates to live events and test held-out responses (AC1) verified: Typecheck passed and 17 focused Vitest tests passed including held-out error <=5%, command capture and ranking. Manifests 7.1.0 and Phase 1 checked.
- [x] Update release metadata and run typecheck and focused Vitest suites (AC2) verified: Typecheck passed and 17 focused Vitest tests passed including held-out error <=5%, command capture and ranking. Manifests 7.1.0 and Phase 1 checked.

## Risks

Avoid training on validation responses. Verify legacy data and aggregation.

## Out of scope

Other Era 8 phases and publishing.

## Notes

> Approved. Skip 'adw prime'. Do NOT run 'adw resume'. Proceed immediately with implementation and verification of Era 8 Phase 1 (v7.1) — Calibrated Token Accounting:

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-15 15:35 UTC, Codex (review: pass): Independent /root/review verified raw preview scaling and token rankings after fixes. Accuracy applies to tested samples. Unrepresentative previews may have higher error. [reviewer: root-review]
- 2026-12-15 15:35 UTC, Codex (handoff): Done: Implemented v7.1 accounting. Typecheck, 17 focused tests and independent review passed.; Next: Commit pending Git write access. No PR or merge requested.; Open: none; Tree: 15 dirty file(s)
