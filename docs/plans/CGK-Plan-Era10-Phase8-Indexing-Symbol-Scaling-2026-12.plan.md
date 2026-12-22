---
title: Plan - Perf: Era10 Phase8 Indexing Symbol Scaling
ticket: local://CGK:CGK-Plan-Era10-Phase8-Indexing-Symbol-Scaling-2026-12
status: planned
priority: medium
state: 
due: 
appetite: M
version: 9.7.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase8-Indexing-Symbol-Scaling-2026-12
agent: Codex
---
# Era10 Phase8 Indexing Symbol Scaling

## Summary

Add a 10× corpus scaling verification test covering `src/ast/indexer.ts` and `src/store/symbols.ts`, asserting warm-query p95 latency stays `<= 2×` the 1× baseline with identical expected results (and fixing any genuine bottleneck uncovered).

## Context

Era 10 Milestone 3 Phase 8 (`v9.7.0`) validates that warm navigation and lookup latency scales sub-linearly / well within 2× baseline when repository corpus size grows 10×.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Deterministic 1× vs 10× corpus scaling test verifies identical expected query results and warm-query p95 latency <= 2× baseline (with any genuine hot-path bottleneck fixed in `src/` if found). Version bumped to `9.7.0`, Phase 8 checked off in `docs/ROADMAP.md`, typecheck + targeted tests pass.

## Steps

- [ ] Add 1x vs 10x corpus scaling test (result equivalence + warm-query p95 <= 2x baseline), fix any bottleneck if needed, bump version to 9.7.0, update roadmap, and verify (AC1)

## Risks

Micro-benchmark jitter on shared CI runners can cause flaky ratios if query counts are too small; run sufficient warmed iterations and take p95 cleanly.

## Out of scope

Phases 9–10 (`v9.8`–`v10.0`).

## Notes

Aaron approved seeding Era 10 and running `/adw-loop` via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
