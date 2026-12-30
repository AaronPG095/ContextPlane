---
title: Plan - Feature: Era12 Phase2 Ubuntu Paths And Timeouts
ticket: local://CGK:CGK-Plan-Era12-Phase2-Ubuntu-Paths-And-Timeouts-2026-12
status: planned
priority: high
state: 
due: 
appetite: 
version: 11.1.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era12-Phase2-Ubuntu-Paths-And-Timeouts-2026-12
agent: Codex
---
# Era12 Phase2 Ubuntu Paths And Timeouts

## Summary

Fix the 3 Ubuntu POSIX path-normalization assertions and the 2 Ubuntu integration test timeouts seen on `main` CI, then bump version to `11.1.0` and check off Era 12 Phase 2 in `docs/ROADMAP.md`.

## Context

GitHub Actions run `52139957941` (`ubuntu-latest`, Node 22) failed 5 tests:
- `test/evidence-manifest.test.ts:19` — POSIX backslash path assertion
- `test/nav-tools.test.ts:71` — POSIX backslash path assertion
- `test/unified-context-engine.test.ts:203` — POSIX backslash path assertion
- `test/compiler-enrichment.test.ts:130` — `TestTimeoutError: Test timed out in 5000ms.`
- `test/edit-symbols-integration.test.ts` — `TestTimeoutError: Test timed out in 5000ms.`

Legitimate POSIX filenames containing backslashes must be preserved; tests asserting Windows-style backslash inputs on POSIX need platform-aware expectations or explicit helper coverage.

## Open questions

None

## Acceptance criteria

- [ ] AC1: `test/evidence-manifest.test.ts:19`, `test/nav-tools.test.ts:71`, and `test/unified-context-engine.test.ts:203` pass on both Windows and Ubuntu without breaking legitimate POSIX backslash filename handling.
- [ ] AC2: `test/compiler-enrichment.test.ts:130` and the failing CLI rollback test in `test/edit-symbols-integration.test.ts` no longer time out at 5000ms under CI load.
- [ ] AC3: `package.json` / `package-lock.json` are bumped to `11.1.0`, `docs/ROADMAP.md` checks off Phase 2 (`v11.1`), and `npm run typecheck` + targeted Vitest suites pass.

## Steps

- [ ] Fix the 3 POSIX path-normalization assertions while preserving legitimate POSIX backslash filenames (AC1)
- [ ] Fix/stabilize the 2 Ubuntu 5000ms integration test timeouts (AC2)
- [ ] Bump version to `11.1.0`, update `docs/ROADMAP.md`, and run targeted verification (AC3)

## Risks

Over-normalizing backslashes on POSIX would break real Unix filenames containing `\`. Keep production path logic POSIX-safe and scope fixes cleanly to test assertions or explicit cross-platform helpers, with targeted Vitest runs verifying both paths.

## Out of scope

Node `22.16.0` runtime floor (shipped in `v11.0.0`) and PR #157 / ADW workflow eligibility (`v11.2.0`).

## Notes

Aaron approved executing `#2` (Era 12 Milestone 1, `v11.0`–`v11.2`) using `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
