---
title: Plan - Feature: Era6 Phase9 Autonomous Context Optimization
ticket: local://CGK:CGK-Plan-Era6-Phase9-Autonomous-Context-Optimization-2026-12
status: planned
priority: 
state: 
due: 
appetite: 
version: 6.0.0
impact: major
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era6-Phase9-Autonomous-Context-Optimization-2026-12
agent: Codex
---
# Era6 Phase9 Autonomous Context Optimization

## Summary

Promote eligible retrieval policies locally and restore deterministic routing on regression. Expose a snapshot and prepare v6.0.0.

## Context

src/retrieval/policy.ts:14 keeps 100 outcomes for shadow scoring. src/tools/retrieval-policy.ts:38 handles explicit overrides and task defaults. Preserve both contracts.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Focused tests cover bounded promotion, rollback and snapshots. Both manifests and the roadmap reflect v6.0 and verification passes.

## Steps

- [ ] Implement policy controls, add tests, update release metadata and run verification (AC1)

## Risks

Guard against noisy evidence, expensive routes and override conflicts with bounded samples and routing tests.

## Out of scope

Publishing, merging, remote telemetry and persistent state.

## Notes

Aaron approved “Approved. Skip 'adw prime'. Proceed immediately with implementation and verification of Era 6 Phase 9 (v6.0) — Autonomous Context Optimization”

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-13 22:05 UTC, Codex (handoff): Done: Phase 9 plan linted and local ticket created on feature branch; Next: Commit the plan once Git index writes are available, start Phase 9, implement and verify; Open: Sandbox denied .git/index.lock and escalation request failed; Tree: 1 dirty file(s)
