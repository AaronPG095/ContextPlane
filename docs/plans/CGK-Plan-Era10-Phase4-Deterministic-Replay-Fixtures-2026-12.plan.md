---
title: Plan - Test: Era10 Phase4 Deterministic Replay Fixtures
ticket: local://CGK:CGK-Plan-Era10-Phase4-Deterministic-Replay-Fixtures-2026-12
status: in-progress
priority: medium
state: 
due: 
appetite: S
version: 9.3.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase4-Deterministic-Replay-Fixtures-2026-12
agent: Codex
branch: feat/v9.3-deterministic-replay
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-22
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-ce5722c7
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 90caac525cc6fd95e1e110e4085c4b18e1ad1fbbcf39c3ed181a5241e8ae5788
---
# Era10 Phase4 Deterministic Replay Fixtures

## Summary

Expand `test/replay-fixtures.test.ts` to verify 100% normalized output equivalence across 10 repeated deterministic runs (and promote Era 10 Milestone 1 to `## Recently Shipped` and Milestone 2 to `## Active Milestone` in `docs/ROADMAP.md` after the fresh GREEN re-audit at `78499bb`).

## Context

Era 10 Milestone 1 (`v9.0.1`–`v9.2.2`) passed the fresh `gpt-6.3-astra` `repo-health` re-audit with **GREEN (0 P0, 0 P1, 0 P2)** and all 4/4 PR #138 CI jobs green (461/461 Windows, 460/460 Ubuntu). Milestone 2 (`v9.3`–`v9.6`) is now unlocked.

## Open questions

None

## Acceptance criteria

- [x] AC1: `test/replay-fixtures.test.ts` verifies 100% normalized output equivalence across 10 repeated runs for replay fixtures (fixing any nondeterminism discovered in `src/` if present). `docs/ROADMAP.md` marks Era 10 M1 Shipped (GREEN at `78499bb`), promotes M2 to Active Milestone, checks off Phase 4 (`v9.3`), and passes `adw roadmap lint --strict`. Version bumped to `9.3.0`, typecheck + targeted tests pass. verified(test): npm.cmd run typecheck passed; npx.cmd vitest run test/replay-fixtures.test.ts passed (1 test, 10 replays); adw.cmd roadmap lint --strict passed (0 warnings)

## Steps

- [x] Add 10-run deterministic replay equivalence check, fix any nondeterminism if found, update roadmap and version to 9.3.0, and verify (AC1) verified(test): npm.cmd run typecheck and npx.cmd vitest run test/replay-fixtures.test.ts passed; strict roadmap lint passed (0 warnings)

## Risks

Volatile timestamps, artifact IDs, or non-sorted map/set iteration could introduce drift across runs; assert strict equality after normalizing only explicitly volatile fields (e.g. durations/temp paths) and never mask ordering nondeterminism.

## Out of scope

Phases 5–10 (`v9.4`–`v10.0`).

## Notes

Aaron approved seeding Era 10 and running `/adw-loop` via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-22 18:13 UTC, Codex (handoff): Done: AC1 and step ticked: 10 local contract replays matched exactly, v9.3.0 bumped, Phase 4 roadmap complete, typecheck/targeted test/strict roadmap lint passed; Next: Host shell independent review and git/PR workflow; Open: none; Tree: 5 dirty file(s)
- 2026-12-22 18:14 UTC, Gemini (review: pass): Independent read-only review passed: 10-run exact replay equivalence preserves ordering, typecheck and strict roadmap lint passed [reviewer: subagent-ce5722c7]
