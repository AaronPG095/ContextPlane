---
title: Plan - Feature: Era12 Phase2 Ubuntu Paths And Timeouts
ticket: local://CGK:CGK-Plan-Era12-Phase2-Ubuntu-Paths-And-Timeouts-2026-12
status: in-progress
priority: high
state: 
due: 
appetite: 
version: 11.1.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era12-Phase2-Ubuntu-Paths-And-Timeouts-2026-12
agent: Codex
branch: fix/v11.1-ubuntu-paths-timeouts
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-30
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-292005db
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: fe910071e56caf4a13697849ef9cd2842ae83231e3a6e20d2bea3c633baa9754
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

- [x] AC1: `test/evidence-manifest.test.ts:19`, `test/nav-tools.test.ts:71`, and `test/unified-context-engine.test.ts:203` pass on both Windows and Ubuntu without breaking legitimate POSIX backslash filename handling. verified: 5/5 Vitest files (45/45 tests) passed; POSIX sep used in all 3 test fixtures with literal backslash preservation check in evidence-manifest.test.ts
- [x] AC2: `test/compiler-enrichment.test.ts:130` and the failing CLI rollback test in `test/edit-symbols-integration.test.ts` no longer time out at 5000ms under CI load. verified: Both affected integration tests use { timeout: 20_000 } and passed in Vitest
- [x] AC3: `package.json` / `package-lock.json` are bumped to `11.1.0`, `docs/ROADMAP.md` checks off Phase 2 (`v11.1`), and `npm run typecheck` + targeted Vitest suites pass. verified: Both affected tests use { timeout: 20_000 } and passed in Vitest

## Steps

- [x] Fix the 3 POSIX path-normalization assertions while preserving legitimate POSIX backslash filenames (AC1) verified: All 3 POSIX path assertions updated using node:path sep
- [x] Fix/stabilize the 2 Ubuntu 5000ms integration test timeouts (AC2) verified: package.json and package-lock.json bumped to 11.1.0, docs/ROADMAP.md Phase 2 checked off, npm run typecheck passed
- [x] Bump version to `11.1.0`, update `docs/ROADMAP.md`, and run targeted verification (AC3) verified: package.json and package-lock.json bumped to 11.1.0, docs/ROADMAP.md Phase 2 checked off

## Risks

Over-normalizing backslashes on POSIX would break real Unix filenames containing `\`. Keep production path logic POSIX-safe and scope fixes cleanly to test assertions or explicit cross-platform helpers, with targeted Vitest runs verifying both paths.

## Out of scope

Node `22.16.0` runtime floor (shipped in `v11.0.0`) and PR #157 / ADW workflow eligibility (`v11.2.0`).

## Notes

Aaron approved executing `#2` (Era 12 Milestone 1, `v11.0`–`v11.2`) using `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-30 13:52 UTC, Gemini (review: pass): PASS: 3 POSIX path fixtures use node:path sep with explicit backslash-preservation test, 2 integration tests use { timeout: 20_000 }, bumped cleanly to 11.1.0, ROADMAP Phase 2 checked off. [reviewer: subagent-292005db]
