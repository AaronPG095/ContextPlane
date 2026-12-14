---
title: Plan - Feature: Era7 Phase4 Evidence Receipts and Manifests
ticket: local://CGK:CGK-Plan-Era7-Phase4-Evidence-Receipts-and-Manifests-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 6.4.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era7-Phase4-Evidence-Receipts-and-Manifests-2026-12
agent: Codex
branch: feat/v6.4-evidence-manifests
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-14
---
# Era7 Phase4 Evidence Receipts and Manifests

## Summary

Track evidence by stable identity within a session. Detect shared lines only at matching revisions.

## Context

src/store/session-dedup.ts:25 tracks payload delivery. docs/ROADMAP.md:161 reserves Phase 4 for v6.4.

## Open questions

None

## Acceptance criteria

- [x] AC1: Equivalent evidence has stable IDs and sessions retain unique receipts independently. verified: npm run typecheck passed and all 6 evidence-manifest tests passed. Both package files at 6.4.0 and Phase 4 checked.
- [x] AC2: Only intersecting ranges of the same source and revision overlap. verified: npm run typecheck passed and all 6 evidence-manifest tests passed. Both package files at 6.4.0 and Phase 4 checked.
- [x] AC3: Both package files report 6.4.0, Phase 4 is checked and targeted verification passes. verified: npm run typecheck passed and all 6 evidence-manifest tests passed. Both package files at 6.4.0 and Phase 4 checked.

## Steps

- [x] Implement manifest APIs and test identity, isolation and overlap (AC1) (AC2) verified: npm run typecheck passed and all 6 evidence-manifest tests passed. Both package files at 6.4.0 and Phase 4 checked.
- [x] Update versions and roadmap and run typecheck and focused tests (AC3) verified: npm run typecheck passed and all 6 evidence-manifest tests passed. Both package files at 6.4.0 and Phase 4 checked.

## Risks

Guard against stale revisions and caller mutation with regression tests.

## Out of scope

Wiring new MCP tools and publishing a release.

## Notes

Aaron said "Approved. Skip 'adw prime'. Proceed immediately with implementation and verification of Era 7 Phase 4 (v6.4) — Evidence Receipts & Manifests:"

## Progress log
- 2026-12-14 10:28 UTC, Codex (handoff): Done: Implemented v6.4 evidence manifests, updated versions and milestone. Typecheck and 6 focused tests passed.; Next: Independent review and workflow checks before PR.; Open: none; Tree: 6 dirty file(s)
