---
title: Plan - Feature: Era9 Phase8 Scoped Repository Federation
ticket: local://CGK:CGK-Plan-Era9-Phase8-Scoped-Repository-Federation-2026-12
status: planned
priority: medium
state: 
due: 
appetite: M
version: 8.8.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era9-Phase8-Scoped-Repository-Federation-2026-12
agent: Codex
---
# Era9 Phase8 Scoped Repository Federation

## Summary

Add scoped multi-repository federation using explicit root manifests, repo-qualified evidence IDs (`<repo>::<kind>::<id>`), and optional SCIP symbol enrichment hooks so cross-repo lookups stay strictly bounded and unambiguous.

## Context

Era 9 Milestone 3 Phase 8 (`v8.8.0`) begins Federated Workspace Intelligence after Milestone 2 (`v8.4`–`v8.7`) shipped. Existing workspace lookup and indexing stay single-root by default; federation is opt-in via an explicit manifest listing allowed repository IDs and root paths.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Explicit root manifest parser/validator rejects undeclared roots and path escapes, formats/parses repo-qualified evidence IDs deterministically, and supports optional SCIP enrichment interface/hook with zero regression when absent. Typecheck, targeted Vitest tests, version bump (8.8.0), and roadmap checkbox pass.

## Steps

- [ ] Implement scoped federation module, integrate manifest/evidence helpers safely, add tests, bump version to 8.8.0, update roadmap, and verify (AC1)

## Risks

Path traversal or ambiguous evidence IDs could leak files across repositories; validate all manifest roots strictly, reject unknown repo IDs and escaping paths, and test boundary cases.

## Out of scope

Multi-agent working set coordination (`v8.9`) and adaptive default rollout (`v9.0`).

## Notes

Aaron approved looping through all remaining roadmap work via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
