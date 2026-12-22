---
title: Plan - Test: Era10 Phase4 Deterministic Replay Fixtures
ticket: local://CGK:CGK-Plan-Era10-Phase4-Deterministic-Replay-Fixtures-2026-12
status: planned
priority: medium
state: 
due: 
appetite: S
version: 9.3.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase4-Deterministic-Replay-Fixtures-2026-12
agent: Codex
---
# Era10 Phase4 Deterministic Replay Fixtures

## Summary

Expand `test/replay-fixtures.test.ts` to verify 100% normalized output equivalence across 10 repeated deterministic runs (and promote Era 10 Milestone 1 to `## Recently Shipped` and Milestone 2 to `## Active Milestone` in `docs/ROADMAP.md` after the fresh GREEN re-audit at `78499bb`).

## Context

Era 10 Milestone 1 (`v9.0.1`–`v9.2.2`) passed the fresh `gpt-6.3-astra` `repo-health` re-audit with **GREEN (0 P0, 0 P1, 0 P2)** and all 4/4 PR #138 CI jobs green (461/461 Windows, 460/460 Ubuntu). Milestone 2 (`v9.3`–`v9.6`) is now unlocked.

## Open questions

None

## Acceptance criteria

- [ ] AC1: `test/replay-fixtures.test.ts` verifies 100% normalized output equivalence across 10 repeated runs for replay fixtures (fixing any nondeterminism discovered in `src/` if present). `docs/ROADMAP.md` marks Era 10 M1 Shipped (GREEN at `78499bb`), promotes M2 to Active Milestone, checks off Phase 4 (`v9.3`), and passes `adw roadmap lint --strict`. Version bumped to `9.3.0`, typecheck + targeted tests pass.

## Steps

- [ ] Add 10-run deterministic replay equivalence check, fix any nondeterminism if found, update roadmap and version to 9.3.0, and verify (AC1)

## Risks

Volatile timestamps, artifact IDs, or non-sorted map/set iteration could introduce drift across runs; assert strict equality after normalizing only explicitly volatile fields (e.g. durations/temp paths) and never mask ordering nondeterminism.

## Out of scope

Phases 5–10 (`v9.4`–`v10.0`).

## Notes

Aaron approved seeding Era 10 and running `/adw-loop` via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
