---
title: Plan - Feature: Era8 Phase5 Progressive Symbol Delivery
ticket: local://CGK:CGK-Plan-Era8-Phase5-Progressive-Symbol-Delivery-2026-12
status: planned
priority: 
state: 
due: 
appetite: 
version: 7.5.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era8-Phase5-Progressive-Symbol-Delivery-2026-12
agent: Codex
---
# Era8 Phase5 Progressive Symbol Delivery

## Summary

Deliver indexed signatures for compact and minimal requests. Keep standard numbered bodies by default.

## Context

src/tools/read-symbol.ts uses standard layout even though src/render/formatters.ts supports profiles.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Both preview profiles reduce fixture response tokens by at least 30% while standard reads remain compatible. Typecheck and core tests pass.

## Steps

- [ ] Wire progressive profiles, cover token savings, update v7.5 metadata and roadmap, and verify (AC1)

## Risks

Test full source recovery and hash stability to prevent previews being confused with full reads.

## Out of scope

Merge and publication.

## Notes

> Approved. Skip 'adw prime'. Do NOT run 'adw resume'. Proceed immediately with implementation and verification of Era 8 Phase 5 (v7.5) — Progressive Symbol Delivery:

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
