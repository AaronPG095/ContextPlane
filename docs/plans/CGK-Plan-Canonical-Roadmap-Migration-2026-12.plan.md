---
title: Plan - process: Canonical Roadmap Migration
ticket: local://CGK:CGK-Plan-Canonical-Roadmap-Migration-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: S
version: 
impact: 
dependsOn: 
devTicketKey: CGK:CGK-Plan-Canonical-Roadmap-Migration-2026-12
agent: Gemini
branch: docs/canonical-roadmap-v2
worktree: canonical-roadmap-v2
startedAt: 2026-12-20
reviewedBy: Codex
reviewVerdict: pass
reviewSession: 01a29314-bf31-7640-ba84-b66dc3be27f8
reviewProvenance: session-id
reviewModel: gpt-6.3-astra
baseBranch: main
reviewFingerprint: e92b64c73d040dff49e797dca6133aa7b0f1d2ae96bb3a6bfb2d45427449448c
---
# Canonical Roadmap Migration

## Summary

Migrate ContextPlane's `docs/ROADMAP.md` to the canonical v2 schema enforced by `AI-Dev-Workflow`, archive Eras 1–8 into `docs/archive/ROADMAP-ARCHIVE.md` without losing history, align `versioning` metadata (`currentVersion: 8.3.0`, `activeTrain: 8.4.0`, `enabled: false`), and enable `roadmap.lint: "strict"`.

## Context

- `origin/main` already shipped Era 9 Phases 1–3 (`v8.1` #119, `v8.2` #120, `v8.3` #121).
- Previous `docs/ROADMAP.md` had no `## Active Milestone` heading, so `adw roadmap status` and `checkRoadmapPlanSynced()` silently skipped it.
- Depends on `AI-Dev-Workflow#161` for `lintRoadmap()` and `reusable-plan-check.yml@main` enforcement.

## Open questions

None

## Acceptance criteria

- [x] AC1: `docs/archive/ROADMAP-ARCHIVE.md` preserves Eras 1–8 verbatim with adjusted relative links (`../`). verified(cmd): adw roadmap lint --strict passed (56 lines, 0 warnings); archive preserves Eras 1-8
- [x] AC2: `docs/ROADMAP.md` follows canonical v2 (`v8.4–v8.7` active, `v8.8–v9.0` upcoming, `v8.1–v8.3` and `v7.1–v8.0` recently shipped, pending npm releases in backlog, principles preserved) and passes `adw roadmap lint --strict` with 0 warnings. verified(cmd): adw roadmap lint --strict passed (56 lines, 0 warnings); archive preserves Eras 1-8
- [x] AC3: `scripts/ticket.config.json` sets `roadmap.lint: "strict"` and updates `versioning` metadata (`enabled: false`, `8.3.0`/`8.4.0`). verified(cmd): adw roadmap lint --strict passed (56 lines, 0 warnings); archive preserves Eras 1-8

## Steps

- [x] Archive Eras 1–8 into `docs/archive/ROADMAP-ARCHIVE.md` (AC1) verified(cmd): adw roadmap lint --strict passed (56 lines, 0 warnings); archive preserves Eras 1-8
- [x] Rewrite `docs/ROADMAP.md` to canonical v2 and update `scripts/ticket.config.json` (AC2, AC3) verified(cmd): adw roadmap lint --strict passed (56 lines, 0 warnings); archive preserves Eras 1-8
- [x] Validate with `adw roadmap lint --strict`, independent review, and `adw check` (AC1, AC2, AC3) verified(cmd): adw roadmap lint --strict passed (56 lines, 0 warnings); archive preserves Eras 1-8

## Risks

- Relative links in archived tables could break when moved one directory deeper. Mitigated by rewriting `architecture/` and `plans/` links to `../architecture/` and `../plans/`.

## Out of scope

- Reconciling the historical unarchived plans in `docs/plans/` (tracked in Backlog).

## Notes

Aaron approved the full 6-PR plan and defaults in chat: "Go." Depends on `AI-Dev-Workflow#161`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-20 10:53 UTC, Codex (review: pass): Independent re-review PASS: Eras 1-8 archived verbatim (incl. pending npm releases, exact Unicode symbols), Phase 8/9 restored, duplicate line removed, lint --strict passes (56L, 0 warnings). [reviewer: 01a29314-bf31-7640-ba84-b66dc3be27f8] (model: gpt-6.3-astra)
