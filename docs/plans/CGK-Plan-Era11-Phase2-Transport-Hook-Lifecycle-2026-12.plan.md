---
title: Plan - Fix: Era11 Phase2 Transport Hook Lifecycle
ticket: local://CGK:CGK-Plan-Era11-Phase2-Transport-Hook-Lifecycle-2026-12
status: planned
priority: high
state: 
due: 
appetite: M
version: 10.2.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era11-Phase2-Transport-Hook-Lifecycle-2026-12
agent: Codex
---
# Era11 Phase2 Transport Hook Lifecycle

## Summary

Harden transport, hook, and lifecycle boundaries from the v10.0.0 deep audit: enforce remote HTTP auth/host policy (`P0-03`), POSIX process-group `killTree` (`P1-16`), remove unconditional `permissionDecision: 'allow'` from command rewriting (`P1-17`), reject invalid `--tool-profile`/env profiles (`P1-18`), set SQLite `busy_timeout` before WAL negotiation inside cleanup (`P1-19`), and bump `hono` to resolve the low-severity advisory.

## Context

Era 11 Milestone 1 Phase 2 (`v10.2.0`) closes the remote-execution, permission-bypass, profile-downgrade, and process-leak defects documented in `deep_health_audit_v10.md` at `81597be`.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Non-loopback HTTP listeners reject startup without a configured auth secret and enforce explicit host policy with read-only defaults for remote sessions; POSIX `killTree` kills a dedicated process group; `src/hook.ts` rewrites without emitting `permissionDecision: 'allow'`; invalid `--tool-profile`/env profiles throw/exit non-zero instead of defaulting to `full`; `openDatabase` sets `busy_timeout` immediately after open inside cleanup; `hono >= 4.13.26` (`npm audit --omit=dev` clean). Version bumped to `10.2.0`, Phase 2 checked off in `docs/ROADMAP.md`, typecheck + targeted tests pass.

## Steps

- [ ] Fix P0-03, P1-16, P1-17, P1-18, P1-19, and hono bump with regression tests, bump version to 10.2.0, update roadmap, and verify (AC1)

## Risks

Changing HTTP remote defaults or hook output format may break tests expecting writable unauthenticated HTTP or `permissionDecision: 'allow'`; update tests to assert the hardened contract and preserve legitimate loopback workflows.

## Out of scope

Phases 3–9 (`v10.3`–`v10.9`).

## Notes

Aaron approved: "seed and /adw-loop with codex".

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
