---
title: Plan - Feature: Era8 Phase5 Progressive Symbol Delivery
ticket: local://CGK:CGK-Plan-Era8-Phase5-Progressive-Symbol-Delivery-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 7.5.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era8-Phase5-Progressive-Symbol-Delivery-2026-12
agent: Codex
branch: feat/v7.5-progressive-symbol-delivery
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-18
reviewedBy: Codex
reviewVerdict: pass
reviewSession: /root/review75
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: eafdbb7e19c78f4b46c52bde11132b397e6d2e2f6d25e48219c184cf80621d39
---
# Era8 Phase5 Progressive Symbol Delivery

## Summary

Deliver indexed signatures for compact and minimal requests. Keep standard numbered bodies by default.

## Context

src/tools/read-symbol.ts uses standard layout even though src/render/formatters.ts supports profiles.

## Open questions

None

## Acceptance criteria

- [x] AC1: Both preview profiles reduce fixture response tokens by at least 30% while standard reads remain compatible. Typecheck and core tests pass. verified: Typecheck passed, 6 core tests passed including both 30% savings thresholds and source/hash recovery, 17 navigation, server and batch tests passed.

## Steps

- [x] Wire progressive profiles, cover token savings, update v7.5 metadata and roadmap, and verify (AC1) verified: Typecheck passed, 6 core tests passed including both 30% savings thresholds and source/hash recovery, 17 navigation, server and batch tests passed.

## Risks

Test full source recovery and hash stability to prevent previews being confused with full reads.

## Out of scope

Merge and publication.

## Notes

> Approved. Skip 'adw prime'. Do NOT run 'adw resume'. Proceed immediately with implementation and verification of Era 8 Phase 5 (v7.5) — Progressive Symbol Delivery:

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-18 09:37 UTC, Codex (review: pass): No findings. Both previews exceed the fixture target, standard source and hashes preserved, direct and batch forwarding verified. Typecheck and 23 targeted tests passed. [reviewer: /root/review75]
- 2026-12-18 09:37 UTC, Codex (handoff): Done: Implemented v7.5 progressive symbol delivery. Fixture tokens standard 143, compact 52, minimal 17. Typecheck, 23 targeted tests, independent review and ADW check passed.; Next: Publication and merge remain outside the approved scope.; Open: none; Tree: 9 dirty file(s)
