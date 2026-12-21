---
title: Plan - Feature: Era9 Phase4 Incremental Workspace Indexing
ticket: local://CGK:CGK-Plan-Era9-Phase4-Incremental-Workspace-Indexing-2026-12
status: planned
priority: medium
state: 
due: 
appetite: M
version: 8.4.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era9-Phase4-Incremental-Workspace-Indexing-2026-12
agent: Codex
---
# Era9 Phase4 Incremental Workspace Indexing

## Summary

Reuse unchanged workspace index entries across warm starts. Invalidate dirty files and their transitive dependents.

## Context

Integrate src/index/dirty-journal.ts with workspace-index and context-engine.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Warm starts skip unchanged files and invalidate only dirty files and transitive dependents. Release metadata and roadmap reflect 8.4.0.

## Steps

- [ ] Wire journal lifecycle, add regression tests, update release metadata and verify typecheck and both focused suites (AC1)

## Risks

Test stale dependents and unnecessary reindexing with an unrelated file.

## Out of scope

Publishing the package.

## Notes

> Approved.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
