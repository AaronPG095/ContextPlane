---
title: Plan - Feature: Era5 Phase 4 Context Rot Auditor (v4.4)
ticket: local://CGK:CGK-Plan-Era5-Phase4-Context-Rot-Auditor-2026-12
status: in-progress
version: 4.4
impact: minor
devTicketKey: CGK:CGK-Plan-Era5-Phase4-Context-Rot-Auditor-2026-12
agent: Gemini
branch: feat/v4.4-context-rot-auditor
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era5 Phase 4 — Context Rot Auditor

## Summary

Implement `src/tools/context-rot.ts` (`auditContextRot`) and `contextplane rot [--json]` CLI subcommand to inspect session tool events for repeated-read waste, bloat spikes (`>8,000` chars), and soft/critical context-rot thresholds (`>64k` / `>128k` estimated tokens).

## Acceptance criteria

- [x] `auditContextRot` detects repeated-read waste, bloat spikes, and `healthy` / `warn` / `critical` thresholds.
- [x] `contextplane rot [--json]` wired in `src/cli.ts`.
- [x] `test/context-rot.test.ts` passes.
- [x] `package.json` & `package-lock.json` bumped to `4.4.0`, `docs/ROADMAP.md` Phase 4 checked off, and `npm run typecheck; npx vitest run test/context-rot.test.ts` pass.

## Steps

- [x] Implement `src/tools/context-rot.ts`.
- [x] Wire `contextplane rot` in `src/cli.ts`.
- [x] Add `test/context-rot.test.ts`, bump to `4.4.0`, check off Phase 4 in `docs/ROADMAP.md`, and verify.
