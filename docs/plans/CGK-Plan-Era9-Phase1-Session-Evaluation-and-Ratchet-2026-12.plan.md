---
title: Plan - Feature: Era9 Phase1 Session Evaluation and Ratchet
ticket: local://CGK:CGK-Plan-Era9-Phase1-Session-Evaluation-and-Ratchet-2026-12
status: planned
priority: 
state: 
due: 
appetite: 
version: 8.1.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era9-Phase1-Session-Evaluation-and-Ratchet-2026-12
agent: Codex
---
# Era9 Phase1 Session Evaluation and Ratchet

## Summary

Benchmark stateful evidence delivery. Gate correctness and token costs across five session modes.

## Context

benchmarks/task-eval.mjs:72 covers independent cold calls. Exercise src/engine/context-engine.ts:89 directly for reproducible multi-turn transitions.

## Open questions

None

## Acceptance criteria

- [ ] AC1: At least 40 multi-turn scenarios across five modes pass exact o200k_base gates and regression tests on v8.1.0.

## Steps

- [ ] Implement session evaluation, wire ratchet, update release metadata and run requested verification (AC1)

## Risks

Missing evidence could appear cheaper. Check content and delivery mode before accepting costs.

## Out of scope

Production engine changes and later roadmap phases.

## Notes

Aaron approved "Proceed immediately with implementation and verification of Era 9 Phase 1 (v8.1) — Session Evaluation & Ratchet" and explicitly skipped prime and resume.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
