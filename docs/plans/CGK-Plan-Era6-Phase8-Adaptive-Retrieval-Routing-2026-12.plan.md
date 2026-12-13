---
title: Plan - Feature: Era6 Phase8 Adaptive Retrieval Routing
ticket: local://CGK:CGK-Plan-Era6-Phase8-Adaptive-Retrieval-Routing-2026-12
status: planned
priority: 
state: 
due: 
appetite: 
version: 5.8.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era6-Phase8-Adaptive-Retrieval-Routing-2026-12
agent: Codex
---
# Era6 Phase8 Adaptive Retrieval Routing

## Summary

Score local outcomes for shadow recommendations. Keep the existing deterministic policy active.

## Context

src/tools/retrieval-policy.ts:39 handles overrides, task and budget. Reuse it from the new src/retrieval/policy.ts module.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Local outcomes yield shadow scores while deterministic selection remains active. Version 5.8.0 and Phase 8 are recorded and typecheck and focused tests pass.

## Steps

- [ ] Implement scoring and recording, update metadata and verify fallback and routing tests (AC1)

## Risks

Test a conflicting recommendation to catch accidental live routing changes.

## Out of scope

Persisting outcomes and changing live search.

## Notes

Aaron approved "Approved. Skip 'adw prime'. Proceed immediately with implementation and verification of Era 6 Phase 8 (v5.8) — Adaptive Retrieval Routing:"

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
