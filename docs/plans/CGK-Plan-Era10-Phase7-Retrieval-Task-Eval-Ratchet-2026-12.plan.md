---
title: Plan - Test: Era10 Phase7 Retrieval Task Eval Ratchet
ticket: local://CGK:CGK-Plan-Era10-Phase7-Retrieval-Task-Eval-Ratchet-2026-12
status: planned
priority: medium
state: 
due: 
appetite: S
version: 9.6.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase7-Retrieval-Task-Eval-Ratchet-2026-12
agent: Codex
---
# Era10 Phase7 Retrieval Task Eval Ratchet

## Summary

Verify zero retrieval-quality and task-eval regressions across `test/search-eval.test.ts` and `test/task-eval.test.ts` while retaining all M1 thresholds and promoting Era 10 Milestone 2 (`v9.3`–`v9.6`) to Shipped.

## Context

Era 10 Milestone 2 Phase 7 (`v9.6.0`) concludes M2 (Reliability, Parity & Evals) and unlocks Era 10 Milestone 3 (Scale, Autonomy & v10.0 Release).

## Open questions

None

## Acceptance criteria

- [ ] AC1: `test/search-eval.test.ts`, `test/task-eval.test.ts`, and `npm run ratchet` pass with zero retrieval-quality or task-eval regressions and all M1 thresholds retained (unified task reduction >= 35%, discovery schema budgets <= 700 / <= 450, literal evidence integrity intact). Version bumped to `9.6.0`, Phase 7 checked off, and Era 10 Milestone 2 marked Shipped in `docs/ROADMAP.md`.

## Steps

- [ ] Verify and lock retrieval & task eval ratchets, fix any regression if found, update roadmap (M2 Shipped) and version to 9.6.0, and verify (AC1)

## Risks

Eval drift can creep in when tuning budgets or headers; enforce explicit assertions matching M1 baselines without relaxing thresholds.

## Out of scope

Milestone 3 (`v9.7`–`v10.0`).

## Notes

Aaron approved seeding Era 10 and running `/adw-loop` via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
