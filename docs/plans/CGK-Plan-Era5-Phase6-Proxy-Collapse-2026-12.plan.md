---
title: Plan - Feature: Era5 Phase 6 MCP Proxy Verb-Dispatch (v4.6)
ticket: local://CGK:CGK-Plan-Era5-Phase6-Proxy-Collapse-2026-12
status: in-progress
version: 4.6
impact: minor
devTicketKey: CGK:CGK-Plan-Era5-Phase6-Proxy-Collapse-2026-12
agent: Gemini
branch: feat/v4.6-proxy-collapse
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era5 Phase 6 — MCP Proxy Verb-Dispatch

## Summary

Add `collapseToolSchemas` and `resolveCollapsedCall` in `src/proxy/tool-schemas.ts` to group multi-tool upstream MCP schemas into domain routers with `verb` enum + `args` + `help` verb, cutting upstream `tools/list` schema size by >50%.

## Acceptance criteria

- [x] `collapseToolSchemas` groups multi-tool upstream schemas by domain prefix with `verb` enum, `args`, and `help` verb.
- [x] `resolveCollapsedCall` expands `(domain, verb, args)` back to the original upstream tool name and arguments.
- [x] `test/proxy-collapse.test.ts` verifies >50% schema size reduction on a 12-tool multi-domain set and round-trip resolution.
- [x] `package.json` & `package-lock.json` bumped to `4.6.0`, `docs/ROADMAP.md` Phase 6 checked off, and `npm run typecheck; npx vitest run test/proxy-collapse.test.ts test/mcp-proxy.test.ts` pass.

## Steps

- [x] Implement `collapseToolSchemas` and `resolveCollapsedCall` in `src/proxy/tool-schemas.ts`.
- [x] Add `test/proxy-collapse.test.ts`, bump to `4.6.0`, check off Phase 6 in `docs/ROADMAP.md`, and verify.
