---
title: Plan - Feature: Era4 Bounded Evidence Set Assembly (v3.7)
ticket: local://CGK:CGK-Plan-Era4-Bounded-Evidence-Set-2026-12
status: in-progress
version: 3.7
impact: minor
blueprint: docs/architecture/CGK-Blueprint-Era4-Context-Retrieval.md
devTicketKey: CGK:CGK-Plan-Era4-Bounded-Evidence-Set-2026-12
agent: Gemini
branch: feat/v3.7-bounded-evidence-set
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era4 Bounded Evidence Set Assembly

## Summary

Implement `src/tools/evidence-set.ts` and `contextplane evidence <file> <symbol>` CLI subcommand to assemble a single bounded, deterministic evidence bundle combining the target declaration (`readSymbol`), 2-hop callers (`impactAnalysis`), and targeted test files within `RESPONSE_CHAR_BUDGET`.

## Acceptance criteria

- [x] `assembleEvidenceSet` in `src/tools/evidence-set.ts` combines target declaration, 2-hop callers, and targeted tests within `RESPONSE_CHAR_BUDGET`.
- [x] `contextplane evidence <file> <symbol>` CLI subcommand wired in `src/cli.ts` while keeping `tools/list` `<900` tokens.
- [x] `test/evidence-set.test.ts` verifies bounded assembly, determinism, and caller/test inclusion.
- [x] `package.json` & `package-lock.json` bumped to `3.7.0`, `docs/ROADMAP.md` Phase 7 checked off, and `npm run typecheck; npx vitest run test/evidence-set.test.ts` pass.

## Steps

- [x] Implement `src/tools/evidence-set.ts`.
- [x] Wire `contextplane evidence` in `src/cli.ts`.
- [x] Add `test/evidence-set.test.ts`, bump to `3.7.0`, check off Phase 7 in `docs/ROADMAP.md`, and verify.
