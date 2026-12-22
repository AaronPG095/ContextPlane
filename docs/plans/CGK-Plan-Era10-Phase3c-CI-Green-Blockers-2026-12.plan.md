---
title: Plan - Fix: Era10 Phase3c CI Green Blockers
ticket: local://CGK:CGK-Plan-Era10-Phase3c-CI-Green-Blockers-2026-12
status: in-progress
priority: high
state: 
due: 
appetite: S
version: 9.2.2
impact: patch
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase3c-CI-Green-Blockers-2026-12
agent: Codex
branch: fix/v9.2.2-ci-green-blockers
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-22
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-96784e81
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 4ef67cbb83ea4e47097e36981332c85c901ab89856f49bfc5a15e92c112b068c
---
# Era10 Phase3c CI Green Blockers

## Summary

Fix the two full-suite CI blockers identified by the `gpt-6.3-astra` re-audit on PR #137 (`test/large-output.test.ts:185` peak RSS reduction below 40% and `test/task-eval.test.ts:49` `benchmarks/task-eval.mjs` exit 1 at 34.5% vs 35% reduction), and check off `Phase 3b` in `docs/ROADMAP.md`.

## Context

All five original Era 10 audit findings (including 6/6 adaptive flags wired) are resolved at `2face7b`, but full-suite CI failed `large-output.test.ts:185` (35.96% local, 28.55% Ubuntu CI, 17.48% Windows CI vs >=40%) and `task-eval.test.ts:49` (`unified.reduction: 0.345` vs `>=0.35`, with `impact-analysis` response tokens `957 -> 956`).

## Open questions

None

## Acceptance criteria

- [x] AC1: Both `test/large-output.test.ts` (including peak RSS reduction >= 40%) and `test/task-eval.test.ts` (including `unifiedPassed: true` and `reduction >= 0.35`) pass reliably without weakening assertions below legitimate engineering intent. `docs/ROADMAP.md` checks off Phase 3b and Phase 3c, `package.json`/`package-lock.json` bumped to `9.2.2`, and `npm run typecheck` + `npm run ratchet` + targeted tests pass. verified(test): 11/11 targeted tests, typecheck and ratchet pass on Node 22.23.1; unifiedPassed true, 43.19% token reduction, 50.46% RSS reduction (169868 -> 84156 KiB); original gates retained; roadmap and package versions verified

## Steps

- [x] Diagnose and fix task-eval impact-analysis token reduction and large-output bounded RSS reduction, update roadmap and version to 9.2.2, and verify (AC1) verified(test): Node 22.23.1: typecheck and ratchet pass; 11 targeted tests pass; task reduction 43.19%, bounded RSS reduction 50.46%; roadmap and v9.2.2 updated

## Risks

Weakening benchmark thresholds without addressing real root causes hides regressions; inspect `benchmarks/task-eval.mjs` and `src/compress/capture.ts` / `benchmarks/capture-rss.mjs` to fix the actual memory/token inefficiency first.

## Out of scope

Era 10 Milestones 2–3 (locked pending the fresh GREEN re-audit).

## Notes

Aaron approved seeding Era 10 and looping through all remaining work via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-22 18:05 UTC, Codex (handoff): Done: Fixed focused-search allocation and lazy tokenizer initialization; verified task and RSS gates, typecheck, ratchet, roadmap and version; all plan boxes ticked; Next: Host shell independent review and git workflow; Open: none; Tree: 8 dirty file(s)
- 2026-12-22 18:07 UTC, Gemini (review: pass): Independent read-only review passed: focused-search budget preserves complete matches (43.2% task token reduction), lazy tokenizer init eliminates eager RSS bloat (50.5% RSS reduction), zero weakened thresholds, 23/23 targeted tests and typecheck passed [reviewer: subagent-96784e81]
