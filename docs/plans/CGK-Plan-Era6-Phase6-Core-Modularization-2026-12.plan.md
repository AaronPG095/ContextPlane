---
title: Plan - Refactor: Era6 Phase6 Core Modularization
ticket: local://CGK:CGK-Plan-Era6-Phase6-Core-Modularization-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 5.6.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era6-Phase6-Core-Modularization-2026-12
agent: Codex
branch: feat/v5.6-core-modularization
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era6 Phase6 Core Modularization

## Summary

Separate text rendering from retrieval and MCP wiring. Preserve exports and wire output for 5.6.0.

## Context

src/server.ts:367 and 409 format edit messages. src/tools/read-symbol.ts:84 retrieves symbols for rendered responses. Keep indexing and transport out of pure helpers.

## Open questions

None

## Acceptance criteria

- [x] AC1: Rendering is isolated and existing exports and output survive unit and conformance tests. verified: Typecheck passed, 6/6 core and conformance tests passed, all root versions 5.6.0 and Phase 6 checked
- [x] AC2: Both manifests report 5.6.0, Phase 6 is checked and typecheck passes. verified: Typecheck passed, 6/6 core and conformance tests passed, all root versions 5.6.0 and Phase 6 checked

## Steps

- [x] Lock existing behaviour with characterization tests before structural changes (AC1) verified: Baseline core-modularization test passed
- [x] Extract formatters and connect callers (AC1) verified: Typecheck passed, 6/6 core and conformance tests passed, all root versions 5.6.0 and Phase 6 checked
- [x] Update release metadata and verify (AC2) verified: Typecheck passed, 6/6 core and conformance tests passed, all root versions 5.6.0 and Phase 6 checked

## Risks

Assert exact text to detect whitespace and pluralization drift.

## Out of scope

Index schema changes, new tools and publishing.

## Notes

> Approved. Skip 'adw prime' and proceed immediately with implementation and verification of Era 6 Phase 6 (v5.6) — Core Modularization:

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-13 21:48 UTC, Codex (handoff): Done: Extracted rendering and updated v5.6.0 metadata. Typecheck and 19 targeted tests passed.; Next: Open PR after approval; Open: none; Tree: 8 dirty file(s)
