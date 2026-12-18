---
title: Plan - Feature: Era8 Phase4 Live Engine Wiring
ticket: local://CGK:CGK-Plan-Era8-Phase4-Live-Engine-Wiring-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 7.4.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era8-Phase4-Live-Engine-Wiring-2026-12
agent: Codex
branch: feat/v7.4-live-engine-wiring
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-18
---
# Era8 Phase4 Live Engine Wiring

## Summary

Wire the unified engine into live context reads. Preserve existing responses during rollout.

## Context

src/server.ts:260-364 returns map, outline and symbol text directly. src/engine/context-engine.ts:34 supports gated creation and session receipts.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Live reads support shadow, opt-in and default with compatible defaults.
- [ ] AC2: MCP integration and conformance tests and typecheck pass with 7.4.0 metadata and roadmap updated.

## Steps

- [ ] Connect MCP handlers to the engine (AC1)
- [ ] Add integration coverage, update release metadata and verify (AC2)

## Risks

Guard against cross-session delivery reuse and changed legacy output with integration tests.

## Out of scope

Later roadmap phases and merging.

## Notes

> Approved. Skip 'adw prime'. Do NOT run 'adw resume'. Proceed immediately with implementation and verification of Era 8 Phase 4 (v7.4) — Live Engine Wiring:

## Progress log
