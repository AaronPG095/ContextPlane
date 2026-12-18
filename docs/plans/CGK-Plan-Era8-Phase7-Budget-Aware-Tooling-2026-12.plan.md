---
title: Plan - Feature: Era8 Phase7 Budget Aware Tooling
ticket: local://CGK:CGK-Plan-Era8-Phase7-Budget-Aware-Tooling-2026-12
status: planned
priority: 
state: 
due: 
appetite: 
version: 7.7.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era8-Phase7-Budget-Aware-Tooling-2026-12
agent: Codex
---
# Era8 Phase7 Budget Aware Tooling

## Summary

Bound multi-step batch responses by call and session. Measure navigation calls for equivalent results.

## Context

src/tools/batch-query.ts:150 clips by character only. src/server.ts:491 supplies a session ID.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Enforce both token limits and verify at least 20% fewer navigation calls with tests and typecheck.

## Steps

- [ ] Implement session accounting, test batch limits and reduction, and update release metadata (AC1)

## Risks

Count headers, notices and errors. Test exhaustion and session isolation.

## Out of scope

Changing editing tools or publishing a release.

## Notes

> Approved. Skip 'adw prime'. Do NOT run 'adw resume'. Proceed immediately with implementation and verification of Era 8 Phase 7 (v7.7) — Budget-Aware Tooling:

## Progress log

<!-- One line per session/review, added with ticket.mjs -->
