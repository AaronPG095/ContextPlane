---
title: Plan - Fix: Era10 Phase3c CI Green Blockers
ticket: local://CGK:CGK-Plan-Era10-Phase3c-CI-Green-Blockers-2026-12
status: planned
priority: high
state: 
due: 
appetite: S
version: 9.2.2
impact: patch
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase3c-CI-Green-Blockers-2026-12
agent: Codex
---
# Era10 Phase3c CI Green Blockers

## Summary

Fix the two full-suite CI blockers identified by the `gpt-6.3-astra` re-audit on PR #137 (`test/large-output.test.ts:185` peak RSS reduction below 40% and `test/task-eval.test.ts:49` `benchmarks/task-eval.mjs` exit 1 at 34.5% vs 35% reduction), and check off `Phase 3b` in `docs/ROADMAP.md`.

## Context

All five original Era 10 audit findings (including 6/6 adaptive flags wired) are resolved at `2face7b`, but full-suite CI failed `large-output.test.ts:185` (35.96% local, 28.55% Ubuntu CI, 17.48% Windows CI vs >=40%) and `task-eval.test.ts:49` (`unified.reduction: 0.345` vs `>=0.35`, with `impact-analysis` response tokens `957 -> 956`).

## Open questions

None

## Acceptance criteria

- [ ] AC1: Both `test/large-output.test.ts` (including peak RSS reduction >= 40%) and `test/task-eval.test.ts` (including `unifiedPassed: true` and `reduction >= 0.35`) pass reliably without weakening assertions below legitimate engineering intent. `docs/ROADMAP.md` checks off Phase 3b and Phase 3c, `package.json`/`package-lock.json` bumped to `9.2.2`, and `npm run typecheck` + `npm run ratchet` + targeted tests pass.

## Steps

- [ ] Diagnose and fix task-eval impact-analysis token reduction and large-output bounded RSS reduction, update roadmap and version to 9.2.2, and verify (AC1)

## Risks

Weakening benchmark thresholds without addressing real root causes hides regressions; inspect `benchmarks/task-eval.mjs` and `src/compress/capture.ts` / `benchmarks/capture-rss.mjs` to fix the actual memory/token inefficiency first.

## Out of scope

Era 10 Milestones 2–3 (locked pending the fresh GREEN re-audit).

## Notes

Aaron approved seeding Era 10 and looping through all remaining work via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
