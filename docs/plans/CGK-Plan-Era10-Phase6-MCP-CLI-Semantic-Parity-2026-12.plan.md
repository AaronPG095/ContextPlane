---
title: Plan - Test: Era10 Phase6 MCP CLI Semantic Parity
ticket: local://CGK:CGK-Plan-Era10-Phase6-MCP-CLI-Semantic-Parity-2026-12
status: in-progress
priority: medium
state: 
due: 
appetite: S
version: 9.5.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase6-MCP-CLI-Semantic-Parity-2026-12
agent: Codex
branch: feat/v9.5-mcp-cli-parity
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-22
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-fc1a458f
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: ce659f67ee4cb97389b22c6e056540285ea91e24a3d927457ad037e475913e16
---
# Era10 Phase6 MCP CLI Semantic Parity

## Summary

Verify 100% semantic parity between MCP (`src/server.ts`) and CLI (`src/cli.ts`) across shared command fixtures including success output, non-zero exit/error paths, and `fetch_chunk` continuation/pagination.

## Context

Era 10 Milestone 2 Phase 6 (`v9.5.0`) hardens contract-based client parity so agents receive identical evidence, error semantics, and continuation tokens regardless of transport.

## Open questions

None

## Acceptance criteria

- [x] AC1: Shared parity test suite exercises both MCP and CLI on identical fixtures covering normal output, repeated paths, non-zero error exit, unknown artifact error, and continuation pagination with 100% semantic parity (fixing any real transport mismatch uncovered). Version bumped to `9.5.0`, Phase 6 checked off in `docs/ROADMAP.md`, typecheck + targeted tests pass. verified(test): npm run typecheck passed; 30/30 tests across MCP/CLI parity, MCP server, telemetry flow, artifact pagination and structural evidence; large-output parity regression passed (1/1).

## Steps

- [x] Add shared MCP/CLI semantic parity test suite, fix any mismatch discovered, bump version to 9.5.0, update roadmap, and verify (AC1) verified(test): Shared fixtures and compatibility regressions passed; version and roadmap updated.

## Risks

Formatting differences (trailing newline, volatile artifact IDs/durationMs) can create noisy diffs; normalize only explicitly volatile metadata and strictly compare evidence content, exit codes, error flags, and continuation ranges.

## Out of scope

Phases 7–10 (`v9.6`–`v10.0`).

## Notes

Aaron approved seeding Era 10 and running `/adw-loop` via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-22 18:24 UTC, Codex (handoff): Done: Phase 6 implemented; typecheck, 30 targeted tests and large-output parity regression passed; AC1 and step ticked.; Next: Host shell runs independent review and Git/PR workflow.; Open: none; Tree: 10 dirty file(s)
- 2026-12-22 18:26 UTC, Gemini (review: pass): Independent read-only review passed: unified CLI/MCP headers, MCP isError on non-zero exit, 38/38 targeted tests and typecheck passed [reviewer: subagent-fc1a458f]
