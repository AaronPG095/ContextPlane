---
title: Plan - Feature: Era5 Phase 9 Unified Eval Gate & v5.0.0 Release (v5.0)
ticket: local://CGK:CGK-Plan-Era5-Phase9-Unified-Eval-Gate-2026-12
status: in-progress
version: 5.0
impact: minor
devTicketKey: CGK:CGK-Plan-Era5-Phase9-Unified-Eval-Gate-2026-12
agent: Codex
branch: feat/v5.0-unified-eval-gate
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era5 Phase 9 — Unified Eval Gate & v5.0.0 Release

## Summary

Add `"eval:v5"` unified evaluation gate (`typecheck`, `build`, `bench`, `bench:nav`, `bench:search`, `bench:policy`) in `package.json`, bump to `5.0.0`, check off Phase 9 (`v5.0`) in `docs/ROADMAP.md`, verify `scripts/smoke-tarball.mjs`, and publish `contextplane@5.0.0` to npm.

## Acceptance criteria

- [x] `"eval:v5"` script in `package.json` passes end-to-end.
- [x] `node scripts/smoke-tarball.mjs` passes for `contextplane@5.0.0`.
- [x] `package.json` & `package-lock.json` bumped to `5.0.0` and `docs/ROADMAP.md` Phase 9 checked off.
- [x] `contextplane@5.0.0` published to npm.

## Steps

- [x] Add `"eval:v5"` to `package.json`, bump to `5.0.0`, and check off Phase 9 in `docs/ROADMAP.md`.
- [x] Run `npm run eval:v5` and `node scripts/smoke-tarball.mjs`.
- [x] Merge PR and publish `contextplane@5.0.0` to npm.
