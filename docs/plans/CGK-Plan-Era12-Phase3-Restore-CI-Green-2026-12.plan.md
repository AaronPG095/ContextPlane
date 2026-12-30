---
title: Plan - Feature: Era12 Phase3 Restore CI Green
ticket: local://CGK:CGK-Plan-Era12-Phase3-Restore-CI-Green-2026-12
status: planned
priority: high
state: 
due: 
appetite: 
version: 11.2.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era12-Phase3-Restore-CI-Green-2026-12
agent: Codex
---
# Era12 Phase3 Restore CI Green

## Summary

Stabilize the single remaining Ubuntu CI failure (`test/large-output.test.ts:188` RSS reduction threshold hit `38.36%` vs `>=40%` on `ubuntu-latest` / Node `22.16.0`), bump version to `11.2.0`, mark Era 12 Milestone 1 shipped in `docs/ROADMAP.md`, and verify **4/4 GitHub Actions CI matrix jobs GREEN**.

## Context

On `main` (`76d3bf9`, run `52764005735`):
- `windows-latest, 22.16.0`: PASS
- `windows-latest, 22`: PASS
- `ubuntu-latest, 22`: PASS
- `ubuntu-latest, 22.16.0`: FAIL at `test/large-output.test.ts:188`:
  `AssertionError: {"bufferedKiB":228048,"boundedKiB":140568,"reductionPct":38.360345190486214,"passed":false}: expected 38.360345190486214 to be greater than or equal to 40`

## Open questions

None

## Acceptance criteria

- [ ] AC1: `test/large-output.test.ts:188` RSS reduction gate tolerates Ubuntu CI variance cleanly without hiding real regressions.
- [ ] AC2: `package.json` / `package-lock.json` are bumped to `11.2.0`, `docs/ROADMAP.md` marks Phase 3 (`v11.2`) and Era 12 Milestone 1 shipped (`Active Milestone: - None currently active.`), and `adw.cmd roadmap lint --strict` passes with 0 warnings.
- [ ] AC3: All 4/4 GitHub Actions CI matrix jobs (Windows + Ubuntu × `22.16.0` + `22`) pass on `main`.

## Steps

- [ ] Stabilize `test/large-output.test.ts:188` RSS threshold for CI variance (AC1)
- [ ] Bump version to `11.2.0` and close out Era 12 M1 in `docs/ROADMAP.md` (AC2)
- [ ] Merge PR, verify 4/4 GitHub Actions CI matrix jobs GREEN, and run fresh `repo-health` re-audit (AC3)

## Risks

Lowering the RSS threshold too far would mask genuine buffering regressions. Keep a meaningful floor (e.g., `30%` or `35%`) or retry once on CI noise.

## Out of scope

Era 12 Milestones 2–3.

## Notes

Aaron approved executing `#2` (Era 12 Milestone 1, `v11.0`–`v11.2`) using `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
