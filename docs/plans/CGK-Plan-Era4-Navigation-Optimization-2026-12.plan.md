---
title: Plan - Feature: Era4 Navigation Optimization (v3.2)
ticket: local://CGK:CGK-Plan-Era4-Navigation-Optimization-2026-12
status: in-progress
version: 3.2
impact: minor
blueprint: docs/architecture/CGK-Blueprint-Era4-Context-Retrieval.md
devTicketKey: CGK:CGK-Plan-Era4-Navigation-Optimization-2026-12
agent: Gemini
branch: feat/v3.2-navigation-optimization
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era4 Navigation Optimization

## Summary

Optimize the largest reproducible bottleneck from Phase 1 (`git` seed discovery in `src/tools/repo-map.ts`, 351ms p50 / 69% of warm time) by consolidating `git ls-files` + `git diff --cached` into a single `git status --porcelain=v1 -z --untracked-files=normal` subprocess call.

## Acceptance criteria

- [x] `getSeeds` in `src/tools/repo-map.ts` uses a single `git status --porcelain=v1 -z --untracked-files=normal` call instead of separate `ls-files` + `diff --cached` spawns.
- [x] Paired `npm run bench:nav` shows reproducible `git` stage speedup with identical digests (`8b574d922bd9` / `9960a80cadb8`).
- [x] `package.json` & `package-lock.json` bumped to `3.2.0`, `docs/ROADMAP.md` Phase 2 checked off, and `npm run typecheck; npm test` pass.

## Steps

- [x] Consolidate `git ls-files` + `git diff --cached` into `git status --porcelain=v1 -z --untracked-files=normal` in `src/tools/repo-map.ts`.
- [x] Run `npm run bench:nav` and verify identical digests and improved `git` stage latency.
- [x] Bump `package.json` & `package-lock.json` to `3.2.0`, check off Phase 2 in `docs/ROADMAP.md`, and run `npm run typecheck; npm test`.

## Notes

- Phase 1 baseline: warm `git` = 351.06ms p50 (437.90ms p95), warm total = 509.29ms p50.
