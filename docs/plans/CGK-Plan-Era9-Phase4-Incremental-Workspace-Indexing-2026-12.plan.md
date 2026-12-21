---
title: Plan - Feature: Era9 Phase4 Incremental Workspace Indexing
ticket: local://CGK:CGK-Plan-Era9-Phase4-Incremental-Workspace-Indexing-2026-12
status: in-progress
priority: medium
state: 
due: 
appetite: M
version: 8.4.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era9-Phase4-Incremental-Workspace-Indexing-2026-12
agent: Codex
branch: feat/v8.4-incremental-workspace-indexing
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-21
reviewedBy: Codex
reviewVerdict: pass
reviewSession: /root/review
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 30953a3a350eeebc08af6c6f21ce8add4d54416626e2b0e8e44782fbec504984
---
# Era9 Phase4 Incremental Workspace Indexing

## Summary

Reuse unchanged workspace index entries across warm starts. Invalidate dirty files and their transitive dependents.

## Context

Integrate src/index/dirty-journal.ts with workspace-index and context-engine.

## Open questions

None

## Acceptance criteria

- [x] AC1: Warm starts skip unchanged files and invalidate only dirty files and transitive dependents. Release metadata and roadmap reflect 8.4.0. verified: Typecheck and build passed. Vitest passed 18 focused tests and 27 AST, consistency, store and watcher tests.

## Steps

- [x] Wire journal lifecycle, add regression tests, update release metadata and verify typecheck and both focused suites (AC1) verified: Typecheck and build passed. Vitest passed 18 focused tests and 27 AST, consistency, store and watcher tests.

## Risks

Test stale dependents and unnecessary reindexing with an unrelated file.

## Out of scope

Publishing the package.

## Notes

> Approved.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-21 09:31 UTC, Codex (review: pass): Independent review passed after watcher recovery fix. Typecheck, build, 19 focused tests and watcher failure smoke passed. [reviewer: /root/review]
- 2026-12-21 09:32 UTC, Codex (handoff): Done: Phase 4 implemented and independently reviewed. Typecheck, build, 19 focused tests, 27 adjacent tests and watcher retry smoke passed.; Next: Resolve wider suite failures before shipping. Reruns reproduced telemetry, task evaluation and large-output memory failures.; Open: none; Tree: 15 dirty file(s)
