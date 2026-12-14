---
title: Plan - Feature: Era7 Phase5 Delta Delivery and Recovery
ticket: local://CGK:CGK-Plan-Era7-Phase5-Delta-Delivery-and-Recovery-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 6.5.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era7-Phase5-Delta-Delivery-and-Recovery-2026-12
agent: Codex
branch: feat/v6.5-delta-delivery
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-14
---
# Era7 Phase5 Delta Delivery and Recovery

## Summary

Deliver only changed lines when a session has a verified base. Recover exact text on a miss.

## Context

src/evidence/manifest.ts:28 stores range receipts without text. docs/ROADMAP.md:162 tracks v6.5.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Unchanged and edited evidence round-trip with only changed lines sent. Missing or mismatched bases return exact full text. Both packages report 6.5.0 and Phase 5 is checked.

## Steps

- [ ] Implement evidence deltas, add regression tests, update versions and roadmap, and run typecheck and both evidence suites (AC1)

## Risks

Test stale receipts, session isolation and exact line endings.

## Out of scope

Publishing and transport changes.

## Notes

Approved. Skip 'adw prime'. Proceed immediately with implementation and verification of Era 7 Phase 5 (v6.5) — Delta Delivery & Recovery:

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
