---
title: Plan - Fix: Era12 Phase1 Node FTS5 Runtime Floor
ticket: local://CGK:CGK-Plan-Era12-Phase1-Node-FTS5-Runtime-Floor-2026-12
status: planned
priority: high
state: 
due: 
appetite: S
version: 11.0.0
impact: major
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era12-Phase1-Node-FTS5-Runtime-Floor-2026-12
agent: Codex
---
# Era12 Phase1 Node FTS5 Runtime Floor

## Summary

Raise the minimum supported Node.js version from `>=22.13.0` to `>=22.16.0` (matching the first Node 22 build with SQLite FTS5 enabled) in `package.json`, `package-lock.json`, `.github/workflows/ci.yml`, and `README.md`, and emit an actionable error message in `src/store/db.ts` when FTS5 is unavailable.

## Context

Both Windows and Ubuntu CI jobs on Node `22.13.0` failed to initialize SQLite FTS5 (`src/store/db.ts:70`). Node `22.16.0` enables FTS5 in its bundled SQLite build.

## Open questions

None

## Acceptance criteria

- [ ] AC1: `package.json` `engines.node` (and `package-lock.json`) require `>=22.16.0`; `.github/workflows/ci.yml` tests `22.16.0` and `22`; `src/store/db.ts` catches missing FTS5 and throws an actionable error mentioning Node `>=22.16.0` and FTS5; unit test verifies the actionable error path; `README.md` matches; version bumped to `11.0.0`; Phase 1 checked off in `docs/ROADMAP.md`; typecheck + targeted tests + strict roadmap lint pass.

## Steps

- [ ] Update Node floor to 22.16.0 in package/CI/README, add actionable FTS5 diagnostic in db.ts with test, bump to 11.0.0, update roadmap, and verify (AC1)

## Risks

Older Node 22.13–22.15 users will see an explicit engine warning / actionable FTS5 error instead of a raw SQLite syntax failure.

## Out of scope

Ubuntu backslash assertions & timeouts (`v11.1`) and ADW workflow eligibility (`v11.2`).

## Notes

Aaron approved: "#2" (seed Era 12 M1 and `/adw-loop` with Codex).

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
