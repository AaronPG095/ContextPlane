---
title: Plan - Feature: Era9 Phase9 Coordinated Agent Working Sets
ticket: local://CGK:CGK-Plan-Era9-Phase9-Coordinated-Agent-Working-Sets-2026-12
status: planned
priority: medium
state: 
due: 
appetite: M
version: 8.9.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era9-Phase9-Coordinated-Agent-Working-Sets-2026-12
agent: Codex
---
# Era9 Phase9 Coordinated Agent Working Sets

## Summary

Add coordinated agent working sets with shared validated evidence metadata and lease-aware handoffs so concurrent agents reuse verified context and cut duplicate retrieval tokens by >= 40% across a 3-agent fixture.

## Context

Era 9 Milestone 3 Phase 9 (`v8.9.0`) builds on scoped repository federation (`v8.8`), persistent continuity (`v8.3`), and bounded retrieval (`v8.5`). Multiple agents working on related tasks currently re-fetch the same evidence unless metadata and leases are coordinated.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Coordinated working set store shares validated evidence metadata with TTL/expiry leases, supports lease-aware handoffs (no double-claim, clean expiry/reclaim), invalidates entries on content hash mismatch, and reduces duplicate retrieval tokens by >= 40% across a 3-agent fixture. Typecheck, targeted Vitest tests, version bump (8.9.0), and roadmap checkbox pass.

## Steps

- [ ] Implement coordinated agent working set module, export cleanly, add tests including 3-agent duplicate-token benchmark, bump version to 8.9.0, update roadmap, and verify (AC1)

## Risks

Stale evidence metadata or stuck leases could mislead or block agents; enforce content-hash validation, monotonic/configurable lease TTL expiry with safe reclaim, and deterministic unit tests.

## Out of scope

Default rollout and npm publish (`v9.0`).

## Notes

Aaron approved looping through all remaining roadmap work via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
