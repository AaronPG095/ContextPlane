---
title: Plan - Feature: Native Navigation Batch Pipeline
ticket: local://CGK:CGK-Plan-Native-Navigation-Batch-Pipeline-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
dependsOn: 
devTicketKey: CGK:CGK-Plan-Native-Navigation-Batch-Pipeline-2026-12
agent: Gemini
branch: feat/nav-batch-pipeline
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-15
reviewedBy: Codex
reviewVerdict: warn
reviewSession: codex-astra
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: bfb648d5980ce93bf75996f70d997d4b47a3b9be72e33be1d3cba5a516a62e7f
pr: https://github.com/AaronPG095/ContextPlane/pull/103
---
# Native Navigation Batch Pipeline

## Summary

Add a declarative, strictly read-only `batch_query` tool (`src/tools/batch-query.ts`) exposed under an opt-in `toolProfile: 'batch'` (`--tool-profile batch`) so agents can chain `repo_map` → `symbol_outline` → `read_symbol` → `find_references` → `fetch_chunk` in a single call while keeping the default `'full'` profile under the 900-token ratchet gate.

## Context

- `src/server.ts`: registers tools per `toolProfile` (`'full' | 'compact' | 'minimal'`).
- `npm run ratchet`: enforces `tools/list < 900` `o200k_base` tokens on `'full'` (currently 872 tokens).
- `src/tools/response-budget.ts`: exports `RESPONSE_CHAR_BUDGET`.

## Open questions

None

## Acceptance criteria

- [x] AC1: `src/tools/batch-query.ts` implements `batchQuerySchema` and `runBatchQuery` for `repo_map`, `symbol_outline`, `read_symbol`, `find_references`, and `fetch_chunk` (zero new deps, strictly read-only, budget-enforced, partial-error resilient). verified: test/batch-query.test.ts (2/2 pass)
- [x] AC2: `src/server.ts` supports `toolProfile: 'batch'` exposing `batch_query` while keeping `'full'` unchanged at 8 tools (< 900 tokens). verified: server.ts batch profile + full unchanged
- [x] AC3: `src/cli.ts` supports `--tool-profile <full|compact|minimal|batch>` (and `CONTEXTPLANE_TOOL_PROFILE`) and `README.md` documents it. verified: cli.ts + README.md updated
- [x] AC4: `npm run typecheck`, `npm run build`, `test/batch-query.test.ts`, `test/mcp-server.test.ts`, `npm run ratchet`, and `npm run bench:nav` all pass. verified: typecheck, build, batch-query + mcp-server tests, ratchet 872, bench:nav pass

## Steps

- [x] Implement `src/tools/batch-query.ts` with `batchQuerySchema` and `runBatchQuery` (AC1) verified: src/tools/batch-query.ts created
- [x] Wire `toolProfile: 'batch'` into `src/server.ts`, `--tool-profile` into `src/cli.ts`, and document in `README.md` (AC2, AC3) verified: server.ts, cli.ts, README.md updated
- [x] Add unit and MCP server tests in `test/batch-query.test.ts` and run full verification (AC4) verified: test/batch-query.test.ts + ratchet + bench:nav pass

## Risks

- Adding a tool to `'full'` would break the 900-token ratchet; mitigated by gating `batch_query` behind `toolProfile: 'batch'`.

## Out of scope

- Mutating or shell tools (`run_compact`, `edit_symbol`, `edit_symbols`) inside `batch_query`.

## Notes

Approved plan: PR 3 of 4 (`ContextPlane` native read-only navigation batch pipeline).

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-15 10:38 UTC, Codex (review: warn): Codex gpt-6.3-astra: read-only allowlist, error isolation, full profile unchanged (872 tokens). Warn: single-step truncation can cut a read_symbol cursor (recoverable by standalone read_symbol; non-blocking). Prior test gap (truncation not exercised) fixed and verified. [reviewer: codex-astra]
