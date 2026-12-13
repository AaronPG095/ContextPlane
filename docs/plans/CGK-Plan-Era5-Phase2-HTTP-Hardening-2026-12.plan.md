---
title: Plan - Feature: Era5 Phase 2 HTTP Daemon Hardening & Publish (v4.2)
ticket: local://CGK:CGK-Plan-Era5-Phase2-HTTP-Hardening-2026-12
status: in-progress
version: 4.2
impact: minor
devTicketKey: CGK:CGK-Plan-Era5-Phase2-HTTP-Hardening-2026-12
agent: Gemini
branch: feat/v4.2-http-daemon-hardening
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era5 Phase 2 — HTTP Daemon Hardening & Publish

## Summary

Add idle session expiry (`idleTimeoutMs`, default 30m, overridable via `options.idleTimeoutMs` or `CONTEXTPLANE_HTTP_IDLE_MS`) to `src/http/server.ts` so disconnected HTTP clients without `DELETE` are evicted cleanly, verify with `test/http.test.ts`, and publish `contextplane@4.2.0` to npm.

## Acceptance criteria

- [x] `src/http/server.ts` tracks `lastActivity` per HTTP session and sweeps/closes idle sessions on an `unref()`'d interval cleared on shutdown.
- [x] `test/http.test.ts` verifies idle session eviction with a short `idleTimeoutMs`.
- [x] `package.json` & `package-lock.json` bumped to `4.2.0`, `docs/ROADMAP.md` Phase 2 checked off, and `npm run typecheck; npx vitest run test/http.test.ts` pass.
- [x] `contextplane@4.2.0` published to npm.

## Steps

- [x] Add idle session expiry to `src/http/server.ts`.
- [x] Add idle eviction test to `test/http.test.ts`.
- [x] Bump to `4.2.0`, check off Phase 2 in `docs/ROADMAP.md`, verify, merge, and publish to npm.
