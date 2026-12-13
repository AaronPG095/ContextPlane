---
title: Plan - Refactor: Era6 Phase6 Core Modularization
ticket: local://CGK:CGK-Plan-Era6-Phase6-Core-Modularization-2026-12
status: planned
priority: 
state: 
due: 
appetite: 
version: 5.6.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era6-Phase6-Core-Modularization-2026-12
agent: Codex
---
# Era6 Phase6 Core Modularization

## Summary

Separate text rendering from retrieval and MCP wiring. Preserve exports and wire output for 5.6.0.

## Context

src/server.ts:367 and 409 format edit messages. src/tools/read-symbol.ts:84 retrieves symbols for rendered responses. Keep indexing and transport out of pure helpers.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Rendering is isolated and existing exports and output survive unit and conformance tests.
- [ ] AC2: Both manifests report 5.6.0, Phase 6 is checked and typecheck passes.

## Steps

- [ ] Lock existing behaviour with characterization tests before structural changes (AC1)
- [ ] Extract formatters and connect callers (AC1)
- [ ] Update release metadata and verify (AC2)

## Risks

Assert exact text to detect whitespace and pluralization drift.

## Out of scope

Index schema changes, new tools and publishing.

## Notes

> Approved. Skip 'adw prime' and proceed immediately with implementation and verification of Era 6 Phase 6 (v5.6) — Core Modularization:

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
