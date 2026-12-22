---
title: Plan - Feature: Era9 Phase8 Scoped Repository Federation
ticket: local://CGK:CGK-Plan-Era9-Phase8-Scoped-Repository-Federation-2026-12
status: in-progress
priority: medium
state: 
due: 
appetite: M
version: 8.8.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era9-Phase8-Scoped-Repository-Federation-2026-12
agent: Codex
branch: feat/v8.8-scoped-repository-federation
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-22
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-b9ee1bc7
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 2d67c1c3bee1822492312ba52b411d4c957e65f6e00cab994e3ed995acaabe1a
---
# Era9 Phase8 Scoped Repository Federation

## Summary

Add scoped multi-repository federation using explicit root manifests, repo-qualified evidence IDs (`<repo>::<kind>::<id>`), and optional SCIP symbol enrichment hooks so cross-repo lookups stay strictly bounded and unambiguous.

## Context

Era 9 Milestone 3 Phase 8 (`v8.8.0`) begins Federated Workspace Intelligence after Milestone 2 (`v8.4`–`v8.7`) shipped. Existing workspace lookup and indexing stay single-root by default; federation is opt-in via an explicit manifest listing allowed repository IDs and root paths.

## Open questions

None

## Acceptance criteria

- [x] AC1: Explicit root manifest parser/validator rejects undeclared roots and path escapes, formats/parses repo-qualified evidence IDs deterministically, and supports optional SCIP enrichment interface/hook with zero regression when absent. Typecheck, targeted Vitest tests, version bump (8.8.0), and roadmap checkbox pass. verified(test): npm.cmd run typecheck passed; targeted Vitest scoped-manifest, evidence-manifest, federation: 20/20 passed; version 8.8.0 and Phase 8 roadmap checked

## Steps

- [x] Implement scoped federation module, integrate manifest/evidence helpers safely, add tests, bump version to 8.8.0, update roadmap, and verify (AC1) verified(test): Implemented and verified with npm.cmd run typecheck and 20 targeted Vitest tests

## Risks

Path traversal or ambiguous evidence IDs could leak files across repositories; validate all manifest roots strictly, reject unknown repo IDs and escaping paths, and test boundary cases.

## Out of scope

Multi-agent working set coordination (`v8.9`) and adaptive default rollout (`v9.0`).

## Notes

Aaron approved looping through all remaining roadmap work via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-22 15:59 UTC, Codex (handoff): Done: Scoped federation API, tests, version 8.8.0 and Phase 8 roadmap complete; typecheck and 20 targeted tests passed; all plan items ticked.; Next: Host shell independent review and Git/PR workflow.; Open: none; Tree: 7 dirty file(s)
- 2026-12-22 16:00 UTC, Gemini (review: pass): Independent read-only review passed: strict manifest & symlink-safe path resolution, deterministic repo-qualified IDs, graceful SCIP no-op; 20/20 tests and typecheck passed [reviewer: subagent-b9ee1bc7]
