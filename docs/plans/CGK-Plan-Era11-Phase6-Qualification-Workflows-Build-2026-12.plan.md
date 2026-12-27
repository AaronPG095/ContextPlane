---
title: Plan - Fix: Era11 Phase6 Qualification Workflows Build
ticket: local://CGK:CGK-Plan-Era11-Phase6-Qualification-Workflows-Build-2026-12
status: planned
priority: high
state: 
due: 
appetite: M
version: 10.6.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era11-Phase6-Qualification-Workflows-Build-2026-12
agent: Codex
---
# Era11 Phase6 Qualification Workflows Build

## Summary

Unify qualification, CI, and publish checks (`npm run qualify`), fix broken references to absent `scripts/ticket.mjs` / `scripts/sync.mjs` in workflows and helper scripts, add no-emit test typechecking (`P2-12`), clean `dist/` before building and reject stale tarball artifacts (`P2-13`), and promote Era 11 Milestone 2 to `## Recently Shipped` and Milestone 3 to `## Active Milestone`.

## Context

Era 11 Milestone 2 Phase 6 (`v10.6.0`) closes the remaining qualification, workflow, test-typecheck, and packaging hygiene gaps documented in `deep_health_audit_v10.md` at `81597be`.

## Open questions

None

## Acceptance criteria

- [ ] AC1: `package.json` defines `npm run qualify` (aligned with `.github/workflows/ci.yml` and `scripts/smoke-tarball.mjs`) covering clean build, typecheck (including `tsconfig.test.json` with 0 diagnostics, `P2-12`), full tests, benchmarks, ratchet, and tarball smoke; `build` cleans `dist/` first and `smoke-tarball.mjs` rejects unexpected/stale emitted files (`P2-13`); `.github/workflows/ticket-done.yml`, `scripts/sync-repos.ps1`, and `scripts/hooks/adw-hook.mjs` no longer invoke absent `scripts/ticket.mjs` / `scripts/sync.mjs`. Version bumped to `10.6.0`, Phase 6 checked off, M2 moved to `## Recently Shipped`, M3 promoted to `## Active Milestone` (`adw roadmap lint --strict` 0 warnings).

## Steps

- [ ] Align qualify/CI/smoke-tarball, fix absent script refs, add tsconfig.test.json (fix all diagnostics), clean dist build, bump to 10.6.0, promote M3 in roadmap, and verify (AC1)

## Risks

Running full `npm run qualify` takes several minutes; verify the targeted build/typecheck/smoke-tarball/benchmark steps cleanly and ensure `tsconfig.test.json` fixes only real type issues without weakening compiler strictness.

## Out of scope

Phases 7–9 (`v10.7`–`v10.9`).

## Notes

Aaron approved: "seed and /adw-loop with codex".

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
