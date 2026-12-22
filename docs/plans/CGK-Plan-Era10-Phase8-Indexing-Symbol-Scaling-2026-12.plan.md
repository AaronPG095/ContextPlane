---
title: Plan - Perf: Era10 Phase8 Indexing Symbol Scaling
ticket: local://CGK:CGK-Plan-Era10-Phase8-Indexing-Symbol-Scaling-2026-12
status: in-progress
priority: medium
state: 
due: 
appetite: M
version: 9.7.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase8-Indexing-Symbol-Scaling-2026-12
agent: Codex
branch: feat/v9.7-indexing-scaling
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-22
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-dd3be2a9
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: d7462f142b88fafc5ffd4d1e1cab6ef82d90012edc5e9e7b0eef7a5845b562f3
---
# Era10 Phase8 Indexing Symbol Scaling

## Summary

Add a 10× corpus scaling verification test covering `src/ast/indexer.ts` and `src/store/symbols.ts`, asserting warm-query p95 latency stays `<= 2×` the 1× baseline with identical expected results (and fixing any genuine bottleneck uncovered).

## Context

Era 10 Milestone 3 Phase 8 (`v9.7.0`) validates that warm navigation and lookup latency scales sub-linearly / well within 2× baseline when repository corpus size grows 10×.

## Open questions

None

## Acceptance criteria

- [x] AC1: Deterministic 1× vs 10× corpus scaling test verifies identical expected query results and warm-query p95 latency <= 2× baseline (with any genuine hot-path bottleneck fixed in `src/` if found). Version bumped to `9.7.0`, Phase 8 checked off in `docs/ROADMAP.md`, typecheck + targeted tests pass. verified(test): 20 vs 200 indexed TS modules, expected results identical; p95 ms search 0.165700/0.166900, lookup 0.068100/0.064100, refs 0.309700/0.315800, callers 0.011300/0.011100, outline 0.090400/0.095500; max ratio 1.056x; typecheck and targeted Vitest pass; version and roadmap updated

## Steps

- [x] Add 1x vs 10x corpus scaling test (result equivalence + warm-query p95 <= 2x baseline), fix any bottleneck if needed, bump version to 9.7.0, update roadmap, and verify (AC1) verified(test): 20 vs 200 corpus test passed all five query gates, maximum p95 ratio 1.056x; npm typecheck passed; 9.7.0 and Phase 8 roadmap updated

## Risks

Micro-benchmark jitter on shared CI runners can cause flaky ratios if query counts are too small; run sufficient warmed iterations and take p95 cleanly.

## Out of scope

Phases 9–10 (`v9.8`–`v10.0`).

## Notes

Aaron approved seeding Era 10 and running `/adw-loop` via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-22 18:34 UTC, Codex (handoff): Done: Phase 8 scaling test, 9.7.0 version, roadmap, typecheck and targeted tests complete; AC and step ticked; Next: Host shell independent review and Git operations; Open: none; Tree: 5 dirty file(s)
- 2026-12-22 18:35 UTC, Gemini (review: pass): Independent read-only review passed: 1x vs 10x queries identical, real warm-query p95 ratios 0.946x–1.060x (<=2x, no synthetic floor), typecheck and Vitest passed [reviewer: subagent-dd3be2a9]
