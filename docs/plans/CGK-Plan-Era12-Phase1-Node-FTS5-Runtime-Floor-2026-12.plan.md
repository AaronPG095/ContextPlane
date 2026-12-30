---
title: Plan - Fix: Era12 Phase1 Node FTS5 Runtime Floor
ticket: local://CGK:CGK-Plan-Era12-Phase1-Node-FTS5-Runtime-Floor-2026-12
status: in-progress
priority: high
state: 
due: 
appetite: S
version: 11.0.0
impact: major
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era12-Phase1-Node-FTS5-Runtime-Floor-2026-12
agent: Codex
branch: fix/v11.0-node-fts5-runtime-floor
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-30
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-3d95b2d0
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: c44706d2eebf0eac25a9dd3304ea30198cd15c6c1db7368b7259a183896d211d
---
# Era12 Phase1 Node FTS5 Runtime Floor

## Summary

Raise the minimum supported Node.js version from `>=22.13.0` to `>=22.16.0` (matching the first Node 22 build with SQLite FTS5 enabled) in `package.json`, `package-lock.json`, `.github/workflows/ci.yml`, and `README.md`, and emit an actionable error message in `src/store/db.ts` when FTS5 is unavailable.

## Context

Both Windows and Ubuntu CI jobs on Node `22.13.0` failed to initialize SQLite FTS5 (`src/store/db.ts:70`). Node `22.16.0` enables FTS5 in its bundled SQLite build.

## Open questions

None

## Acceptance criteria

- [x] AC1: `package.json` `engines.node` (and `package-lock.json`) require `>=22.16.0`; `.github/workflows/ci.yml` tests `22.16.0` and `22`; `src/store/db.ts` catches missing FTS5 and throws an actionable error mentioning Node `>=22.16.0` and FTS5; unit test verifies the actionable error path; `README.md` matches; version bumped to `11.0.0`; Phase 1 checked off in `docs/ROADMAP.md`; typecheck + targeted tests + strict roadmap lint pass. verified: npm run typecheck including tests passed, store and ledger Vitest 13/13 passed on Node 22.23.1, adw roadmap lint --strict passed

## Steps

- [x] Update Node floor to 22.16.0 in package/CI/README, add actionable FTS5 diagnostic in db.ts with test, bump to 11.0.0, update roadmap, and verify (AC1) verified: npm run typecheck including tests passed, store and ledger Vitest 13/13 passed on Node 22.23.1, adw roadmap lint --strict passed

## Risks

Older Node 22.13–22.15 users will see an explicit engine warning / actionable FTS5 error instead of a raw SQLite syntax failure.

## Out of scope

Ubuntu backslash assertions & timeouts (`v11.1`) and ADW workflow eligibility (`v11.2`).

## Notes

Aaron approved: "#2" (seed Era 12 M1 and `/adw-loop` with Codex).

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-30 13:45 UTC, Codex (handoff): Done: Phase 1 implemented, AC1 and step ticked, typecheck, 13 tests and strict roadmap lint passed; Next: Host shell handles independent review and Git; Open: none; Tree: 9 dirty file(s)
- 2026-12-30 13:46 UTC, Gemini (review: pass): PASS: v11.0.0 Node 22.16.0 FTS5 floor aligned across package/CI/docs, actionable FTS5 error with db.close() cleanup covered in test/store.test.ts. [reviewer: subagent-3d95b2d0]
