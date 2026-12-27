---
title: Plan - Fix: Era11 Phase5 Trustworthy Evals Runtime Floor
ticket: local://CGK:CGK-Plan-Era11-Phase5-Trustworthy-Evals-Runtime-Floor-2026-12
status: in-progress
priority: high
state: 
due: 
appetite: S
version: 10.5.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era11-Phase5-Trustworthy-Evals-Runtime-Floor-2026-12
agent: Codex
branch: fix/v10.5-trustworthy-evals-runtime-floor
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-27
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-b3eabc94
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 556678427c8c325c8af3e04bea8b4bff1abfb4a69b885ee15401e2dd7ffacd0b
---
# Era11 Phase5 Trustworthy Evals Runtime Floor

## Summary

Fix the three benchmark-trustworthiness and runtime-floor defects (`P1-21`, `P1-22`, `P1-23`) from `deep_health_audit_v10.md`: ensure `search-eval.mjs` and `policy-replay.mjs` actually run hybrid retrieval when testing hybrid mode, fix `navigation-profile.mjs` TTL/watch positional arguments and digest assertions, and raise `engines.node` to `>=22.13.0` matching Node SQLite API requirements.

## Context

Era 11 Milestone 2 Phase 5 (`v10.5.0`) eliminates misleading benchmark passes where hybrid mode silently ran lexically and watch profiling never activated the watcher, and aligns the published Node.js engine range with `DatabaseSync.function()`.

## Open questions

None

## Acceptance criteria

- [x] AC1: `benchmarks/search-eval.mjs` and `benchmarks/policy-replay.mjs` pass the real hybrid mode into `SymbolStore` and prove hybrid execution via a semantic-only fixture (`P1-21`); `benchmarks/navigation-profile.mjs` passes valid TTL/dbPath/watch arguments, validates flags, checks digests, and reports `watcherActive: true` in watch mode (`P1-22`); `package.json` `engines.node` is `>=22.13.0` and `.github/workflows/ci.yml` matches (`P1-23`). Version bumped to `10.5.0`, Phase 5 checked off in `docs/ROADMAP.md`, typecheck + targeted tests + `navigation-profile.mjs` pass. verified: Typecheck passed, 7 targeted tests passed including hybrid probes and ratchet, navigation digests matched with watcherActive true, Node floor 22.13.0 and version 10.5.0 verified

## Steps

- [x] Fix P1-21, P1-22, and P1-23 with regression tests, bump version to 10.5.0, update roadmap, and verify (AC1) verified: P1-21 through P1-23 implemented, roadmap updated, typecheck, targeted Vitest and navigation profile passed

## Risks

Activating real hybrid retrieval in `search-eval.mjs` / `policy-replay.mjs` may change measured ranking metrics slightly; verify actual nDCG/hit metrics honestly and never weaken gates.

## Out of scope

Phases 6–9 (`v10.6`–`v10.9`).

## Notes

Aaron approved: "seed and /adw-loop with codex".

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-27 10:52 UTC, Gemini (review: pass): Independent read-only review passed (roadmap em-dash nit fixed): P1-21 explicit hybrid mode & semantic-probe.mjs, P1-22 navigation-profile positional contract & watcherActive:true, P1-23 engines.node >=22.13.0 & ci.yml; tests & typecheck passed [reviewer: subagent-b3eabc94]
