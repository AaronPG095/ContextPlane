---
title: Plan - Feature: Era10 Phase3 Runtime Adaptive Defaults
ticket: local://CGK:CGK-Plan-Era10-Phase3-Runtime-Adaptive-Defaults-2026-12
status: planned
priority: high
state: 
due: 
appetite: M
version: 9.2.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase3-Runtime-Adaptive-Defaults-2026-12
agent: Codex
---
# Era10 Phase3 Runtime Adaptive Defaults

## Summary

Wire `src/navigation/adaptive-default.ts` into the live runtime (`createGatekeeperServer` / workspace session startup) so all six Era 9 flags are consumed deterministically with benchmark-gate fallback, clearing the remaining P1 finding from the Era 10 audit.

## Context

Era 10 Milestone 1 Phase 3 (`v9.2.0`) clears the final P1 finding before the mandatory fresh `GREEN` `repo-health` re-audit gate: `adaptive-default.ts` previously resolved six feature flags with zero runtime consumers.

## Open questions

None

## Acceptance criteria

- [ ] AC1: `resolveAdaptiveWorkspaceEngineDefaults` is consumed at runtime during server/workspace initialization with safe fallback to baseline when metrics are missing or fail gates (weighted session token cost drop >= 45%, warm nav p95 drop >= 50%, 0 regressions) or when opted out. Tests verify all 6 flags are exposed/consumed at runtime, fallback triggers on missing/failing gates and opt-out, and typecheck + targeted Vitest + ratchet pass. Version bumped to 9.2.0 and Phase 3 checked off in docs/ROADMAP.md.

## Steps

- [ ] Consume adaptive-default resolver in live server/session runtime, add tests, bump version to 9.2.0, update roadmap, and verify (AC1)

## Risks

Activating adaptive defaults blindly without real metrics could silently enable unverified behavior; ensure missing metrics always select conservative baseline defaults and expose resolved policy clearly for inspection and testing.

## Out of scope

Milestones 2–3 (locked pending the fresh GREEN `repo-health` re-audit).

## Notes

Aaron approved seeding Era 10 and running `/adw-loop` via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
