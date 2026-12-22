---
title: Plan - Release: Era10 Phase10 v10.0 Release Qualification
ticket: local://CGK:CGK-Plan-Era10-Phase10-v10-0-Release-Qualification-2026-12
status: planned
priority: high
state: 
due: 
appetite: S
version: 10.0.0
impact: major
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase10-v10-0-Release-Qualification-2026-12
agent: Codex
---
# Era10 Phase10 v10.0 Release Qualification

## Summary

Qualify and prepare `contextplane@10.0.0` by running 3 consecutive clean verification runs across all Era 10 gates (typecheck, build, ratchet, replay, incremental differential, MCP/CLI parity, evals, 10x scaling, 1,000-transition lease/federation hardening, tarball smoke), bumping to `10.0.0`, and marking Era 10 Milestone 3 Shipped in `docs/ROADMAP.md`.

## Context

Era 10 Milestones 1 (`v9.0.1`–`v9.2.2`, GREEN at `78499bb`), 2 (`v9.3`–`v9.6`), and 3 Phases 8–9 (`v9.7`–`v9.9`) are all merged and verified on `main`.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Three consecutive clean verification runs pass (typecheck, build, ratchet, Era 10 qualification Vitest suite, tarball smoke) with zero regressions. Version bumped to `10.0.0` in `package.json`/`package-lock.json`, Phase 10 checked off and Era 10 M3 moved to `## Recently Shipped` in `docs/ROADMAP.md` (`Active Milestone` = `- None currently active.`, `adw roadmap lint --strict` 0 warnings).

## Steps

- [ ] Bump to 10.0.0, update roadmap (M3 Shipped), run 3 consecutive qualification runs + tarball smoke, and verify (AC1)

## Risks

Publishing directly from Codex sandbox is disallowed; host shell handles git merge and `npm publish --access public --ignore-scripts` after independent review and PR merge.

## Out of scope

Post-v10.0 feature work.

## Notes

Aaron approved seeding Era 10 and running `/adw-loop` via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
