---
title: Plan - Feature: Era9 Phase5 Bounded Hybrid Retrieval
ticket: local://CGK:CGK-Plan-Era9-Phase5-Bounded-Hybrid-Retrieval-2026-12
status: planned
priority: medium
state: 
due: 
appetite: M
version: 8.5.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era9-Phase5-Bounded-Hybrid-Retrieval-2026-12
agent: Codex
---
# Era9 Phase5 Bounded Hybrid Retrieval

## Summary

Limit hybrid retrieval work using indexed candidates. Preserve exact identifier matches ahead of fusion.

## Context

src/store/semantic.ts:99 scores the entire scope before truncation. src/store/symbols.ts:745 delegates hybrid searches. A limit after scoring leaves search cost unbounded.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Hybrid search bounds semantic scoring and RRF inputs, protects exact matches and passes semantic quality, latency, typecheck and ratchet checks at 8.5.0.

## Steps

- [ ] Implement indexed candidate selection, bounded fusion and exact protection, add semantic regression tests and update version and roadmap (AC1)

## Risks

Candidate truncation can lose rare aliases. Test late matches, scoped queries and ranking quality.

## Out of scope

Changes to lexical-only ranking and later roadmap phases.

## Notes

Aaron approved: “Approved. Skip 'adw prime'. Do NOT run 'adw resume'. Proceed immediately with implementation and verification of Era 9 Phase 5 (v8.5) — Bounded Hybrid Retrieval:”

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
