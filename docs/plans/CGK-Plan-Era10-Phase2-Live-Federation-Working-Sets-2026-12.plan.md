---
title: Plan - Feature: Era10 Phase2 Live Federation Working Sets
ticket: local://CGK:CGK-Plan-Era10-Phase2-Live-Federation-Working-Sets-2026-12
status: planned
priority: high
state: 
due: 
appetite: M
version: 9.1.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase2-Live-Federation-Working-Sets-2026-12
agent: Codex
---
# Era10 Phase2 Live Federation Working Sets

## Summary

Wire `src/federation/scoped-manifest.ts` and `src/federation/working-sets.ts` into live MCP and CLI runtime paths so both transports support scoped multi-repo evidence access, lease-aware handoffs, and validated evidence reuse without exceeding the tool-schema token budget.

## Context

Era 10 Milestone 1 Phase 2 (`v9.1.0`) clears two P1 findings from the `gpt-6.3-astra` `repo-health` audit at `e0f7e59`: both `scoped-manifest.ts` and `working-sets.ts` were library-only exports with zero MCP or CLI runtime callers.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Both MCP (gated to `batch`/opt-in profile so `full` and `compact` tool-schema budgets remain <= 700 / <= 450 tokens) and CLI expose live scoped manifest resolution and coordinated working-set lease/reuse operations. Two-repository integration tests verify zero scope escapes, stale hash invalidation, lease conflict rejection, clean handoff, and >= 40% duplicate-token reduction across 3 agents. Typecheck, targeted Vitest tests, and ratchet pass. Version bumped to 9.1.0 and Phase 2 checked off in docs/ROADMAP.md.

## Steps

- [ ] Wire scoped-manifest and working-sets into CLI and MCP (schema-budget safe), add live integration tests, bump version to 9.1.0, update roadmap, and verify (AC1)

## Risks

Adding new MCP tools to default `full`/`compact` profiles would blow the prompt-cache tool-schema budget ratchet (`<= 700` / `<= 450`). Gate new MCP tools behind the `batch` profile or existing surface and verify with the ratchet/conformance tests.

## Out of scope

Runtime activation of `adaptive-default.ts` (`v9.2`) and M2/M3 locked targets.

## Notes

Aaron approved seeding Era 10 and running `/adw-loop` via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
