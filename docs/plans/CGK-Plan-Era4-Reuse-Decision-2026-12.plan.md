---
title: Plan - Feature: Era4 Reuse Decision (v3.3)
ticket: local://CGK:CGK-Plan-Era4-Reuse-Decision-2026-12
status: in-progress
version: 3.3
impact: minor
blueprint: docs/architecture/CGK-Blueprint-Era4-Context-Retrieval.md
devTicketKey: CGK:CGK-Plan-Era4-Reuse-Decision-2026-12
agent: Gemini
branch: feat/v3.3-reuse-decision
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era4 Reuse Decision

## Summary

Add justified derived-result reuse for repeat non-query `repo_map` calls in `src/tools/repo-map.ts`, keyed by `store.getGeneration()`, `gitStateFingerprint(rootDir)` (`.git/HEAD` and `.git/index` mtime/size), and request parameters (`prefix`, `maxDepth`, `limit`, `maxSyms`, `focus_files`).

## Acceptance criteria

- [x] Non-query `repoMap` caches results per `SymbolStore` in a bounded `WeakMap` keyed by generation, git state fingerprint, and request parameters.
- [x] Unit test verifies cache hit on repeat calls and invalidation on file edit / git stage.
- [x] `npm run bench:nav` confirms warm latency improvement with identical digests (`8b574d922bd9` / `9960a80cadb8`).
- [x] `package.json` & `package-lock.json` bumped to `3.3.0`, `docs/ROADMAP.md` Phase 3 checked off, and `npm run typecheck; npm test` pass.

## Steps

- [x] Implement bounded `WeakMap` cache + `gitStateFingerprint` in `src/tools/repo-map.ts`.
- [x] Add cache hit & invalidation test in `test/nav-tools.test.ts`.
- [x] Run `npm run bench:nav`, bump to `3.3.0`, check off Phase 3 in `docs/ROADMAP.md`, and run `npm run typecheck; npm test`.
