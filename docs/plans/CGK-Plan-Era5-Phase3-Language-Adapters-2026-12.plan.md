---
title: Plan - Refactor: Era5 Phase 3 Consolidate LanguageIndexAdapters (v4.3)
ticket: local://CGK:CGK-Plan-Era5-Phase3-Language-Adapters-2026-12
status: in-progress
version: 4.3
impact: minor
devTicketKey: CGK:CGK-Plan-Era5-Phase3-Language-Adapters-2026-12
agent: Gemini
branch: feat/v4.3-language-adapters
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era5 Phase 3 — Consolidate LanguageIndexAdapters

## Summary

Verify and consolidate `LanguageIndexAdapter` / `BindingResolver` across TS/JS, Python, Go, Rust, and C#, bump to `4.3.0`, and check off Era 5 Phase 3 in `docs/ROADMAP.md`.

## Acceptance criteria

- [x] `npm run typecheck` and `test/ast.test.ts`, `test/typescript-references.test.ts`, `test/multilanguage-references.test.ts` pass across TS/JS, Python, Go, Rust, and C#.
- [x] `package.json` & `package-lock.json` bumped to `4.3.0` and `docs/ROADMAP.md` Phase 3 checked off.

## Steps

- [x] Verify `ast.test.ts`, `typescript-references.test.ts`, and `multilanguage-references.test.ts`.
- [x] Bump to `4.3.0`, check off Phase 3 in `docs/ROADMAP.md`, and merge PR.
