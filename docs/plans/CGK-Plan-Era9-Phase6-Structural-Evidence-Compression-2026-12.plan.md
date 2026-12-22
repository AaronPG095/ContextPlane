---
title: Plan - Feature: Era9 Phase6 Structural Evidence Compression
ticket: local://CGK:CGK-Plan-Era9-Phase6-Structural-Evidence-Compression-2026-12
status: planned
priority: medium
state: 
due: 
appetite: M
version: 8.6.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era9-Phase6-Structural-Evidence-Compression-2026-12
agent: Codex
---
# Era9 Phase6 Structural Evidence Compression

## Summary

Compress repeated structural evidence in delivered command summaries with deterministic, recoverable references. Require positive byte and exact token savings.

## Context

src/tools/run-compact.ts saves the rule summary and compares deltas before delivery; src/budget/token-counter.ts provides exact token counting. Apply compression at delivery to preserve stored summaries and delta semantics.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Repeated paths, diagnostic messages and stack frames compress losslessly with at least 35% exact token savings on a realistic fixture, no inflation, and integrated output delivery. Version, roadmap, typecheck and targeted tests meet the request.

## Steps

- [ ] Implement module, integrate command summary delivery, add tests, update version and roadmap, and verify (AC1)

## Risks

Reference collisions and output truncation can break recovery; test pass-through and exact expansion, keep dictionaries self-contained, and only apply compression when both byte and token counts strictly decrease.

## Out of scope

Other retrieval and compression rules.

## Notes

Aaron approved: "Approved. Skip 'adw prime'. Do NOT run 'adw resume'. Do NOT run git commit/push/pr (host shell handles git). Implement Era 9 Milestone 2 Phase 6 (v8.6.0): Structural Evidence Compression."

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
