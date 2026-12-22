---
title: Plan - Test: Era10 Phase6 MCP CLI Semantic Parity
ticket: local://CGK:CGK-Plan-Era10-Phase6-MCP-CLI-Semantic-Parity-2026-12
status: planned
priority: medium
state: 
due: 
appetite: S
version: 9.5.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase6-MCP-CLI-Semantic-Parity-2026-12
agent: Codex
---
# Era10 Phase6 MCP CLI Semantic Parity

## Summary

Verify 100% semantic parity between MCP (`src/server.ts`) and CLI (`src/cli.ts`) across shared command fixtures including success output, non-zero exit/error paths, and `fetch_chunk` continuation/pagination.

## Context

Era 10 Milestone 2 Phase 6 (`v9.5.0`) hardens contract-based client parity so agents receive identical evidence, error semantics, and continuation tokens regardless of transport.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Shared parity test suite exercises both MCP and CLI on identical fixtures covering normal output, repeated paths, non-zero error exit, unknown artifact error, and continuation pagination with 100% semantic parity (fixing any real transport mismatch uncovered). Version bumped to `9.5.0`, Phase 6 checked off in `docs/ROADMAP.md`, typecheck + targeted tests pass.

## Steps

- [ ] Add shared MCP/CLI semantic parity test suite, fix any mismatch discovered, bump version to 9.5.0, update roadmap, and verify (AC1)

## Risks

Formatting differences (trailing newline, volatile artifact IDs/durationMs) can create noisy diffs; normalize only explicitly volatile metadata and strictly compare evidence content, exit codes, error flags, and continuation ranges.

## Out of scope

Phases 7–10 (`v9.6`–`v10.0`).

## Notes

Aaron approved seeding Era 10 and running `/adw-loop` via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
