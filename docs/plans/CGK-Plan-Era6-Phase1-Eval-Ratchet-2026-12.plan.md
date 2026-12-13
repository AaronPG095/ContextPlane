---
title: Plan - Feature: Era6 Phase 1 Evaluation Ratchet & Baseline Gate (v5.1)
ticket: local://CGK:CGK-Plan-Era6-Phase1-Eval-Ratchet-2026-12
status: in-progress
version: 5.1
impact: minor
devTicketKey: CGK:CGK-Plan-Era6-Phase1-Eval-Ratchet-2026-12
agent: Codex
branch: feat/v5.1-eval-ratchet-gate
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era6 Phase 1 — Evaluation Ratchet & Baseline Gate

## Summary

Implement `benchmarks/ratchet-gate.mjs` (`npm run ratchet`) and `benchmarks/baseline-v5.json` to enforce non-regression against `v5.0` baselines (search recall, policy replay, `tools/list` <900 tokens), bump to `5.1.0`, and check off Era 6 Phase 1 in `docs/ROADMAP.md`.

## Acceptance criteria

- [x] `benchmarks/baseline-v5.json` + `benchmarks/ratchet-gate.mjs` (`npm run ratchet`) enforce non-regression. verified: npm run ratchet passed all modes and policies (3/3), tools/list 872 tokens
- [x] `test/ratchet-gate.test.ts` passes. verified: npx vitest run test/ratchet-gate.test.ts passed 2/2 including simulated regression
- [x] `package.json` & `package-lock.json` bumped to `5.1.0`, `docs/ROADMAP.md` Era 6 Phase 1 checked off, and `npm run typecheck; npm run ratchet; npx vitest run test/ratchet-gate.test.ts` pass. verified: Both manifests at 5.1.0, roadmap checked, typecheck, ratchet and focused Vitest passed
