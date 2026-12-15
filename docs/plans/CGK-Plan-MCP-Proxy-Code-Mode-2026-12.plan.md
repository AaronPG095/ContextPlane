---
title: Plan - Feature: MCP Proxy Code Mode
ticket: local://CGK:CGK-Plan-MCP-Proxy-Code-Mode-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
dependsOn: 
devTicketKey: CGK:CGK-Plan-MCP-Proxy-Code-Mode-2026-12
agent: Gemini
branch: feat/mcp-proxy-code-mode
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-15
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: d20ececf-be43-40dc-bd41-941cf1f34650
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 7e821d1fa2d118ce253cac729fe62c7ec22056cd8a2a3df281ee28d4ecc76da0
pr: https://github.com/AaronPG095/ContextPlane/pull/102
---
# MCP Proxy Code Mode

## Summary

Add `--code-mode` (with `--allow-writes` opt-in) to `contextplane proxy` so bloated upstream MCP servers collapse to `search_tools`, `execute_code`, and `fetch_chunk`, executing LLM-written JS inside a QuickJS-WASM sandbox with read-only default enforcement.

## Context

- `src/proxy/mcp-proxy.ts`: existing stdio MCP proxy with `shrinkSchemas` and `ArtifactStore` spilling (`fetch_chunk`).
- `src/cli.ts`: parses `contextplane proxy [--shrink-schemas] -- <cmd> [args...]`.
- Core 8-tool server (`src/server.ts`) is untouched here and remains under 900 `o200k_base` tokens (`npm run ratchet`).

## Open questions

None

## Acceptance criteria

- [x] AC1: `quickjs-emscripten` installs with zero native C++ build deps on Windows and executes isolated JS with memory/timeout limits. verified: npm install quickjs-emscripten, QJS: 3
- [x] AC2: `src/proxy/code-mode.ts` provides `searchCatalog`, `isMutatingTool`, `renderToolTypeSignature`, and `executeSandboxedCode` with read-only default enforcement. verified: test/code-mode.test.ts (5/5 pass)
- [x] AC3: `contextplane proxy --code-mode [--allow-writes]` exposes only `search_tools`, `execute_code`, and `fetch_chunk`, spilling oversized results to `ArtifactStore`. verified: e2e stdio proxy test + README.md
- [x] AC4: `npm run typecheck`, `npm run build`, `npm test`, and `npm run ratchet` all pass. verified: typecheck, build, 369/369 tests, ratchet 872 tokens

## Steps

- [x] Install `quickjs-emscripten` and verify WASM execution (AC1) verified: quickjs-emscripten installed
- [x] Implement `src/proxy/code-mode.ts` with search, TS signature rendering, and QuickJS-WASM sandbox (AC2) verified: src/proxy/code-mode.ts created
- [x] Wire `--code-mode` and `--allow-writes` into `src/proxy/mcp-proxy.ts`, `src/cli.ts`, and `README.md` (AC3) verified: mcp-proxy.ts, cli.ts, README.md updated
- [x] Add unit and end-to-end stdio proxy tests in `test/code-mode.test.ts` and run full verification (AC4) verified: test/code-mode.test.ts + full suite pass

## Risks

- QuickJS handle leaks or un-pumped microtasks on async `mcp.call` promises; mitigated by strict `dispose()` in `finally` and pumping `runtime.executePendingJobs()`.

## Out of scope

- Multi-upstream config aggregator (1:1 upstream per proxy command).
- Core 8-tool `src/server.ts` batching (deferred to PR 3).

## Notes

Approved plan: PR 2 of 4 (`ContextPlane` `mcp-proxy --code-mode` with QuickJS-WASM + `search_tools` / `execute_code`).

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-15 08:57 UTC, Gemini (review: pass): Independent review passed after fixing pending QuickJS deferred disposal and blocking direct upstream tools/call in --code-mode. [reviewer: d20ececf-be43-40dc-bd41-941cf1f34650]
- 2026-12-15 08:57 UTC, Gemini (review: pass): Independent review passed after fixing pending QuickJS deferred disposal, blocking direct upstream tools/call in --code-mode, and syncing ROADMAP.md. [reviewer: d20ececf-be43-40dc-bd41-941cf1f34650]
