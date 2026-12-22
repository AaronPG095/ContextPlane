---
title: Plan - Test: Era10 Phase7 Retrieval Task Eval Ratchet
ticket: local://CGK:CGK-Plan-Era10-Phase7-Retrieval-Task-Eval-Ratchet-2026-12
status: in-progress
priority: medium
state: 
due: 
appetite: S
version: 9.6.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase7-Retrieval-Task-Eval-Ratchet-2026-12
agent: Codex
branch: feat/v9.6-eval-ratchet
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-22
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-236d60fe
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 265f317eebc60689b46932a00c799b915759724125e1c64051eeca4dadc747e9
---
# Era10 Phase7 Retrieval Task Eval Ratchet

## Summary

Verify zero retrieval-quality and task-eval regressions across `test/search-eval.test.ts` and `test/task-eval.test.ts` while retaining all M1 thresholds and promoting Era 10 Milestone 2 (`v9.3`–`v9.6`) to Shipped.

## Context

Era 10 Milestone 2 Phase 7 (`v9.6.0`) concludes M2 (Reliability, Parity & Evals) and unlocks Era 10 Milestone 3 (Scale, Autonomy & v10.0 Release).

## Open questions

None

## Acceptance criteria

- [x] AC1: `test/search-eval.test.ts`, `test/task-eval.test.ts`, and `npm run ratchet` pass with zero retrieval-quality or task-eval regressions and all M1 thresholds retained (unified task reduction >= 35%, discovery schema budgets <= 700 / <= 450, literal evidence integrity intact). Version bumped to `9.6.0`, Phase 7 checked off, and Era 10 Milestone 2 marked Shipped in `docs/ROADMAP.md`. verified(test): Six targeted suites: 52/52 passed; npm run ratchet: all gates passed; task eval: unifiedPassed=true, reduction=43.25%, full discovery=699, compact <=450, literal evidence intact; typecheck passed; v9.6.0 and roadmap strict lint 0 warnings.

## Steps

- [x] Verify and lock retrieval & task eval ratchets, fix any regression if found, update roadmap (M2 Shipped) and version to 9.6.0, and verify (AC1) verified(test): All AC1 verification passed (52 tests, ratchet, typecheck, strict roadmap lint).

## Risks

Eval drift can creep in when tuning budgets or headers; enforce explicit assertions matching M1 baselines without relaxing thresholds.

## Out of scope

Milestone 3 (`v9.7`–`v10.0`).

## Notes

Aaron approved seeding Era 10 and running `/adw-loop` via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-22 18:30 UTC, Codex (handoff): Done: Phase 7 implemented and verified; plan AC1 and step ticked; 52 tests passed, ratchet and typecheck passed, roadmap lint clean.; Next: Host shell independent review and git release workflow; Open: none; Tree: 4 dirty file(s)
- 2026-12-22 18:31 UTC, Gemini (review: pass): Independent read-only review passed: eval & ratchet thresholds unweakened (52/52 tests, 43.25% task reduction, full 699, compact 443), M2 shipped, M3 active, strict roadmap lint 0 warnings, typecheck passed [reviewer: subagent-236d60fe]
