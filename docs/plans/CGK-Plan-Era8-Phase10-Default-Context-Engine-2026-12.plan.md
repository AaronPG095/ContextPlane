---
title: Plan - Feature: Era8 Phase10 Default Context Engine
ticket: local://CGK:CGK-Plan-Era8-Phase10-Default-Context-Engine-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 8.0.0
impact: major
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era8-Phase10-Default-Context-Engine-2026-12
agent: Codex
branch: feat/v8.0-default-context-engine
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-18
reviewedBy: Codex
reviewVerdict: pass
reviewSession: /root/review
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 6d44f30ffca68889a1fe858067367fdcd097a490a2130e778962031f55b8ea8b
---
# Era8 Phase10 Default Context Engine

## Summary

Enable the unified context engine by default in v8.0. Preserve legacy access and measure the complete task cost.

## Context

src/server.ts:119 defaults to full discovery. benchmarks/task-eval.mjs charges discovery only on the legacy side of the response comparison.

## Open questions

None

## Acceptance criteria

- [x] AC1: Default engine and legacy opt-out work, four tasks pass without cost regression and cost per success falls at least 35% with v8.0 metadata. verified(test): Typecheck and build passed, 16 focused tests passed, live MCP 4/4 successful at 1752 vs 1015.5 tokens per task (42.04% reduction), ratchet passed.

## Steps

- [x] Wire server defaults, compare complete task costs, add regression tests and verify release metadata (AC1) verified(test): Typecheck and build passed, 16 focused tests passed, live MCP 4/4 successful at 1752 vs 1015.5 tokens per task (42.04% reduction), ratchet passed.

## Risks

Catalog changes could hide tools. Verify conformance and explicit profiles.

## Out of scope

Publishing and merging.

## Notes

Aaron approved “Approved. Skip 'adw prime'. Do NOT run 'adw resume'.” The branch contained only the draft scaffold at e352896.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-18 10:16 UTC, Codex (handoff): Done: v8.0 implemented, reviewed and verified. Four cold focused searches saved 42.04% with full discovery.; Next: Commit changes when .git is writable. No publishing or merging requested.; Open: none; Tree: 11 dirty file(s)
- 2026-12-18 10:16 UTC, Codex (review: pass): Independent review passed after switching to live default search assembly and separately measured legacy and default MCP calls. Savings apply to four focused repository searches. [reviewer: /root/review]
