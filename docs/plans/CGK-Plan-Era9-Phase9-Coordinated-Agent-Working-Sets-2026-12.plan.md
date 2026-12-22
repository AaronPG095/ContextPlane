---
title: Plan - Feature: Era9 Phase9 Coordinated Agent Working Sets
ticket: local://CGK:CGK-Plan-Era9-Phase9-Coordinated-Agent-Working-Sets-2026-12
status: in-progress
priority: medium
state: 
due: 
appetite: M
version: 8.9.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era9-Phase9-Coordinated-Agent-Working-Sets-2026-12
agent: Codex
branch: feat/v8.9-coordinated-agent-working-sets
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-22
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-a1fe5f96
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: b2a028128b0c8488f53df129a7c4bb467ec1050f1ce332f137a013499c05a135
---
# Era9 Phase9 Coordinated Agent Working Sets

## Summary

Add coordinated agent working sets with shared validated evidence metadata and lease-aware handoffs so concurrent agents reuse verified context and cut duplicate retrieval tokens by >= 40% across a 3-agent fixture.

## Context

Era 9 Milestone 3 Phase 9 (`v8.9.0`) builds on scoped repository federation (`v8.8`), persistent continuity (`v8.3`), and bounded retrieval (`v8.5`). Multiple agents working on related tasks currently re-fetch the same evidence unless metadata and leases are coordinated.

## Open questions

None

## Acceptance criteria

- [x] AC1: Coordinated working set store shares validated evidence metadata with TTL/expiry leases, supports lease-aware handoffs (no double-claim, clean expiry/reclaim), invalidates entries on content hash mismatch, and reduces duplicate retrieval tokens by >= 40% across a 3-agent fixture. Typecheck, targeted Vitest tests, version bump (8.9.0), and roadmap checkbox pass. verified(test): npm.cmd run typecheck passed; targeted Vitest 31/31 passed; three agents: 5040 -> 1850 total tokens (63.29% reduction), 3360 -> 170 duplicate tokens (94.94% reduction); v8.9.0 and Phase 9 roadmap updated

## Steps

- [x] Implement coordinated agent working set module, export cleanly, add tests including 3-agent duplicate-token benchmark, bump version to 8.9.0, update roadmap, and verify (AC1)

## Risks

Stale evidence metadata or stuck leases could mislead or block agents; enforce content-hash validation, monotonic/configurable lease TTL expiry with safe reclaim, and deterministic unit tests.

## Out of scope

Default rollout and npm publish (`v9.0`).

## Notes

Aaron approved looping through all remaining roadmap work via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-22 16:05 UTC, Codex (handoff): Done: Implemented v8.9.0 working-set registry, lease handoff and token accounting; typecheck and 31 targeted tests passed; 94.94% duplicate-token reduction; all steps and AC ticked; Next: Host shell handles independent review and Git/PR lifecycle; Open: none; Tree: 8 dirty file(s)
- 2026-12-22 16:06 UTC, Gemini (review: pass): Independent read-only review passed: monotonic lease lifecycle/handoffs, content-hash invalidation, accurate token accounting (94.94% duplicate reduction), 31/31 tests and typecheck passed [reviewer: subagent-a1fe5f96]
