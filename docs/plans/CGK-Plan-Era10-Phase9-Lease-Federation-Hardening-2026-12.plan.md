---
title: Plan - Test: Era10 Phase9 Lease Federation Hardening
ticket: local://CGK:CGK-Plan-Era10-Phase9-Lease-Federation-Hardening-2026-12
status: in-progress
priority: medium
state: 
due: 
appetite: M
version: 9.9.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase9-Lease-Federation-Hardening-2026-12
agent: Codex
branch: feat/v9.9-lease-federation-hardening
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-22
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-27a7e8dc
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 1797ba7d9f29dfae3d253072b15165051e24ae499e8aa86cf65b92597a590f3e
---
# Era10 Phase9 Lease Federation Hardening

## Summary

Add a seeded property/state-machine test executing 1,000 randomized lease and scoped-federation transitions across multiple agents and two repositories, proving zero double ownership, zero stale content-hash reuse, and zero cross-repo leakage (fixing any genuine bug uncovered).

## Context

Era 10 Milestone 3 Phase 9 (`v9.8`–`v9.9`) stress-tests `src/federation/live.ts`, `src/federation/working-sets.ts`, and `src/federation/scoped-manifest.ts` ahead of `v10.0.0` release qualification.

## Open questions

None

## Acceptance criteria

- [x] AC1: Seeded test runs 1,000 randomized lease/handoff/expiry/reuse/record/scope-escape transitions across multiple agents and repositories, verifying zero double ownership, zero stale evidence reuse, and zero cross-repo leakage (fixing any genuine bug found in `src/`). Version bumped to `9.9.0`, Phase 9 checked off in `docs/ROADMAP.md`, typecheck + targeted tests pass. verified(test): Seed 0x9e3779b9: 1,000 randomized transitions, all operation types in both repos; zero ownership, stale reuse or scope invariant failures; npm run typecheck and targeted Vitest 15/15 passed; v9.9.0 and Phase 9 roadmap updated

## Steps

- [x] Add 1,000-transition randomized lease & federation hardening test, fix any bug discovered in src/, bump version to 9.9.0, update roadmap, and verify (AC1) verified(test): Implemented seeded test; typecheck and all four targeted test files passed (15 tests); version and roadmap updated

## Risks

Boundary TTL expiry (`expiresAt === now`) or post-handoff release by the previous owner are classic subtle races; explicitly include boundary clock ticks, stale owner releases, hash mutations, and traversal attempts in the transition generator.

## Out of scope

Phase 10 (`v10.0.0` release qualification & npm publish).

## Notes

Aaron approved seeding Era 10 and running `/adw-loop` via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-22 18:39 UTC, Codex (handoff): Done: Phase 9 implementation complete, seeded randomized test passed, version and roadmap updated, AC and step ticked; typecheck and targeted tests 15/15 passed; Next: Host shell independent review and git closeout; Open: none; Tree: 5 dirty file(s)
- 2026-12-22 18:40 UTC, Gemini (review: pass): Independent read-only review passed: 1,000 seeded transitions across 3 agents & 2 repos match oracle with zero double ownership, stale reuse, or cross-repo leakage; typecheck and 15/15 tests passed [reviewer: subagent-27a7e8dc]
