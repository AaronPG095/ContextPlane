---
title: Plan - Test: Era10 Phase9 Lease Federation Hardening
ticket: local://CGK:CGK-Plan-Era10-Phase9-Lease-Federation-Hardening-2026-12
status: planned
priority: medium
state: 
due: 
appetite: M
version: 9.9.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase9-Lease-Federation-Hardening-2026-12
agent: Codex
---
# Era10 Phase9 Lease Federation Hardening

## Summary

Add a seeded property/state-machine test executing 1,000 randomized lease and scoped-federation transitions across multiple agents and two repositories, proving zero double ownership, zero stale content-hash reuse, and zero cross-repo leakage (fixing any genuine bug uncovered).

## Context

Era 10 Milestone 3 Phase 9 (`v9.8`–`v9.9`) stress-tests `src/federation/live.ts`, `src/federation/working-sets.ts`, and `src/federation/scoped-manifest.ts` ahead of `v10.0.0` release qualification.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Seeded test runs 1,000 randomized lease/handoff/expiry/reuse/record/scope-escape transitions across multiple agents and repositories, verifying zero double ownership, zero stale evidence reuse, and zero cross-repo leakage (fixing any genuine bug found in `src/`). Version bumped to `9.9.0`, Phase 9 checked off in `docs/ROADMAP.md`, typecheck + targeted tests pass.

## Steps

- [ ] Add 1,000-transition randomized lease & federation hardening test, fix any bug discovered in src/, bump version to 9.9.0, update roadmap, and verify (AC1)

## Risks

Boundary TTL expiry (`expiresAt === now`) or post-handoff release by the previous owner are classic subtle races; explicitly include boundary clock ticks, stale owner releases, hash mutations, and traversal attempts in the transition generator.

## Out of scope

Phase 10 (`v10.0.0` release qualification & npm publish).

## Notes

Aaron approved seeding Era 10 and running `/adw-loop` via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
