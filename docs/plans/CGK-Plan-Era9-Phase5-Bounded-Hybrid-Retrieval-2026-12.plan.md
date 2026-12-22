---
title: Plan - Feature: Era9 Phase5 Bounded Hybrid Retrieval
ticket: local://CGK:CGK-Plan-Era9-Phase5-Bounded-Hybrid-Retrieval-2026-12
status: in-progress
priority: medium
state: 
due: 
appetite: M
version: 8.5.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era9-Phase5-Bounded-Hybrid-Retrieval-2026-12
agent: Codex
branch: feat/v8.5-bounded-hybrid-retrieval
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-21
reviewedBy: Codex
reviewVerdict: warn
reviewSession: /root/review
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: e1be16dfed7e9bf40908ef4bae3f00e205c8456b0ab9b5b9bfc315a4b3f54956
---
# Era9 Phase5 Bounded Hybrid Retrieval

## Summary

Limit hybrid retrieval work using indexed candidates. Preserve exact identifier matches ahead of fusion.

## Context

src/store/semantic.ts:99 scores the entire scope before truncation. src/store/symbols.ts:745 delegates hybrid searches. A limit after scoring leaves search cost unbounded.

## Open questions

None

## Acceptance criteria

- [x] AC1: Hybrid search bounds semantic scoring and RRF inputs, protects exact matches and passes semantic quality, latency, typecheck and ratchet checks at 8.5.0. verified: typecheck passed; semantic tests 6/6 passed (bounded fusion, indexed cap, exact match, recall and latency); ratchet all gates passed

## Steps

- [x] Implement indexed candidate selection, bounded fusion and exact protection, add semantic regression tests and update version and roadmap (AC1) verified: typecheck passed; semantic tests 6/6 passed; ratchet all gates passed

## Risks

Candidate truncation can lose rare aliases. Test late matches, scoped queries and ranking quality.

## Out of scope

Changes to lexical-only ranking and later roadmap phases.

## Notes

Aaron approved: “Approved. Skip 'adw prime'. Do NOT run 'adw resume'. Proceed immediately with implementation and verification of Era 9 Phase 5 (v8.5) — Bounded Hybrid Retrieval:”

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-22 15:36 UTC, Codex (review: warn): Independent review: AC1 satisfied; current writers register semantic_features_v1. Older concurrently running writers on upgraded caches may fail inserts; mixed-version compatibility caveat. [reviewer: /root/review]
- 2026-12-22 15:38 UTC, Codex (review: warn): Independent re-review: legacy migration fixture preserves assertions and confirms concept backfill; targeted tests 13/13, typecheck and ratchet pass. Mixed-version shared-cache writer caveat remains. Full suite also reported telemetry, task-eval and RSS failures. [reviewer: /root/review]
- 2026-12-22 15:39 UTC, Codex (handoff): Done: Implemented v8.5 bounded hybrid retrieval, exact protection, versions and roadmap. Typecheck, semantic/store tests (13/13), and ratchet pass; independent re-review WARN.; Next: Resolve or acknowledge mixed-version cache writer compatibility and broader full-suite failures before shipping.; Open: Full npm test initially had five failures; legacy migration fixture fixed and retested. Two telemetry assertions, task evaluation and RSS threshold remain unverified after fix.; Tree: 9 dirty file(s)
