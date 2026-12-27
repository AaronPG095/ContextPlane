---
title: Plan - Fix: Era11 Phase4 Compaction Pagination Budgets
ticket: local://CGK:CGK-Plan-Era11-Phase4-Compaction-Pagination-Budgets-2026-12
status: planned
priority: high
state: 
due: 
appetite: M
version: 10.4.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era11-Phase4-Compaction-Pagination-Budgets-2026-12
agent: Codex
---
# Era11 Phase4 Compaction Pagination Budgets

## Summary

Fix all seven compaction, pagination, and response-budget integrity defects (`P1-09`–`P1-15`) from `deep_health_audit_v10.md` while keeping `full <= 700` and `compact <= 450` tool-schema token budgets intact.

## Context

Era 11 Milestone 2 Phase 4 (`v10.4.0`) addresses silent truncation, misleading "No change" deltas, unbounded generic summaries, ignored custom `maxChars`, uncapped outline/references, and stripped continuation footers.

## Open questions

None

## Acceptance criteria

- [ ] AC1: `P1-09` pages beyond 50 matches with explicit continuation/truncation; `P1-10` delta comparison preserves file identity, multiplicity, and ordering; `P1-11` short-output search never silently drops the 6th match; `P1-12` caps non-query summaries (no 1 MB diagnostic blowup); `P1-13` `evidence_set` honors custom `maxChars`; `P1-14` `symbol_outline` and `find_references` enforce bounded rendering with truncation/continuation metadata; `P1-15` batch/adaptive delivery preserves continuation footers. `full <= 700` & `compact <= 450` tool-schema budgets retained. Version bumped to `10.4.0`, Phase 4 checked off in `docs/ROADMAP.md`, typecheck + targeted tests + ratchet pass.

## Steps

- [ ] Fix P1-09 through P1-15 with regression tests, bump version to 10.4.0, update roadmap, and verify (AC1)

## Risks

Adding new MCP schema properties could exceed `full <= 700` / `compact <= 450` token budgets; prefer response-level cursors/footers and keep schema edits within budget (verified by conformance test).

## Out of scope

Phases 5–9 (`v10.5`–`v10.9`).

## Notes

Aaron approved: "seed and /adw-loop with codex".

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
