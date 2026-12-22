---
title: Plan - Feature: Era9 Phase6 Structural Evidence Compression
ticket: local://CGK:CGK-Plan-Era9-Phase6-Structural-Evidence-Compression-2026-12
status: in-progress
priority: medium
state: 
due: 
appetite: M
version: 8.6.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era9-Phase6-Structural-Evidence-Compression-2026-12
agent: Codex
branch: feat/v8.6-structural-evidence-compression
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-22
reviewedBy: Codex
reviewVerdict: pass
reviewSession: /root/review
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 1db260d3294d79c86dce4d33f264826c3e5268d6b3bb8e5e0654c72cbf67f548
---
# Era9 Phase6 Structural Evidence Compression

## Summary

Compress repeated structural evidence in delivered command summaries with deterministic, recoverable references. Require positive byte and exact token savings.

## Context

src/tools/run-compact.ts saves the rule summary and compares deltas before delivery; src/budget/token-counter.ts provides exact token counting. Apply compression at delivery to preserve stored summaries and delta semantics.

## Open questions

None

## Acceptance criteria

- [x] AC1: Repeated paths, diagnostic messages and stack frames compress losslessly with at least 35% exact token savings on a realistic fixture, no inflation, and integrated output delivery. Version, roadmap, typecheck and targeted tests meet the request. verified(test): npm.cmd run typecheck and targeted Vitest 4 files/47 tests passed; fixture 1601 to 475 exact tokens (70.33% savings), byte savings, round-trip, collision and delivery/delta checks passed

## Steps

- [x] Implement module, integrate command summary delivery, add tests, update version and roadmap, and verify (AC1) verified(test): npm.cmd run typecheck and targeted Vitest 4 files/47 tests passed; fixture 1601 to 475 exact tokens (70.33% savings)

## Risks

Reference collisions and output truncation can break recovery; test pass-through and exact expansion, keep dictionaries self-contained, and only apply compression when both byte and token counts strictly decrease.

## Out of scope

Other retrieval and compression rules.

## Notes

Aaron approved: "Approved. Skip 'adw prime'. Do NOT run 'adw resume'. Do NOT run git commit/push/pr (host shell handles git). Implement Era 9 Milestone 2 Phase 6 (v8.6.0): Structural Evidence Compression."

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-22 15:46 UTC, Codex (handoff): Done: Phase 6 implementation, version and roadmap updates; 47 targeted tests and typecheck passed; 70.33% exact token reduction; both plan boxes ticked; Next: Host shell handles git and PR; independent review/check pending; Open: none; Tree: 7 dirty file(s)
- 2026-12-22 15:47 UTC, Codex (review: pass): Independent read-only review passed after Unicode separator decoder fix; 48 targeted tests and typecheck passed; 70.33% exact token savings verified [reviewer: /root/review]
