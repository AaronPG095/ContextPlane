---
title: Plan - Feature: Era7 Phase6 Incremental Indexing
ticket: local://CGK:CGK-Plan-Era7-Phase6-Incremental-Indexing-2026-12
status: planned
priority: 
state: 
due: 
appetite: 
version: 6.6.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era7-Phase6-Incremental-Indexing-2026-12
agent: Codex
---
# Era7 Phase6 Incremental Indexing

## Summary

Track dirty files in memory. Invalidate affected enrichment entries through reverse dependencies.

## Context

docs/ROADMAP.md:165 reserves v6.6. package.json:3 currently declares 6.5.0.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Dirty tracking, transitive invalidation and selective cache eviction pass focused tests with version 6.6.0 and Phase 6 checked.

## Steps

- [ ] Implement DirtyJournal, add tests, update release metadata and roadmap, then run typecheck and focused Vitest (AC1)

## Risks

Test circular dependencies and repeated invalidation to guard against loops and stale entries.

## Out of scope

Persistence and file watcher integration.

## Notes

Aaron approved the scope with "Approved. Skip 'adw prime'. Proceed immediately with implementation and verification of Era 7 Phase 6 (v6.6) — Incremental Indexing:"

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
