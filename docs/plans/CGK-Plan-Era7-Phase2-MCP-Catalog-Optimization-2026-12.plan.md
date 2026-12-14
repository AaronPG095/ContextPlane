---
title: Plan - Feature: Era7 Phase2 MCP Catalog Optimization
ticket: local://CGK:CGK-Plan-Era7-Phase2-MCP-Catalog-Optimization-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 6.2.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era7-Phase2-MCP-Catalog-Optimization-2026-12
agent: Codex
branch: feat/v6.2-mcp-catalog
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-14
reviewedBy: Codex
reviewVerdict: pass
reviewSession: /root/review
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: d2581a30f81f19af6585ea28ed1fad41fcd35be218b01d07ebc00487f00f5e6a
---
# Era7 Phase2 MCP Catalog Optimization

## Summary

Offer smaller MCP catalogs to reduce startup cost. Preserve full by default.

## Context

src/server.ts:114 registers each session. test/conformance.test.ts:48 measures default transport catalogs.

## Open questions

None

## Acceptance criteria

- [x] AC1: Profiles shrink progressively below 900 o200k_base tokens and release metadata reflects v6.2.0. verified: v6.2.0 typecheck passed, 4 conformance tests passed (full 874, compact 599, minimal 274), all ratchet gates passed

## Steps

- [x] Implement profiles, test catalogs, update release metadata and run typecheck, conformance and ratchet. (AC1) verified: v6.2.0 typecheck passed, 4 conformance tests passed (full 874, compact 599, minimal 274), all ratchet gates passed

## Risks

Check exposed names and hidden calls to prevent profile leaks.

## Out of scope

Transport flags and deployment.

## Notes

Aaron approved "Approved. Skip 'adw prime'. Proceed immediately with implementation and verification of Era 7 Phase 2 (v6.2) — MCP Catalog Optimization:"

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-14 10:13 UTC, Codex (review: pass): Full default preserved, smaller catalogs restrict registration and schemas, read-only sessions exclude commands and edits. Release metadata and verification evidence match AC1. [reviewer: /root/review]
- 2026-12-14 10:13 UTC, Codex (handoff): Done: Implemented v6.2.0 catalog profiles and verified typecheck, conformance, ratchet and independent review.; Next: Check remote PR state before shipping when authorized.; Open: none; Tree: 7 dirty file(s)
