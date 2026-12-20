---
title: Plan - Feature: Era9 Phase2 Cache Stable Discovery
ticket: local://CGK:CGK-Plan-Era9-Phase2-Cache-Stable-Discovery-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 8.2.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era9-Phase2-Cache-Stable-Discovery-2026-12
agent: Codex
branch: feat/v8.2-cache-stable-discovery
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-20
---
# Era9 Phase2 Cache Stable Discovery

## Summary

Reduce discovery overhead in v8.2.0. Keep the serialized tool catalog stable across calls.

## Context

src/server.ts:163 registers tools in session order. test/conformance.test.ts:52 caps full discovery at 780 tokens and compares compact against full.

## Open questions

None

## Acceptance criteria

- [x] AC1: Repeated tools/list JSON is identical and full and compact use at most 700 and 450 o200k_base tokens respectively. Version 8.2.0 and Phase 2 are recorded. verified(test): Typecheck, conformance 4/4, MCP server 4/4 and ratchet passed. Full 697 and compact <=450 o200k_base tokens.

## Steps

- [x] Compress discovery, test ordering and budgets, update release metadata and run typecheck, conformance and ratchet (AC1) verified(test): Typecheck, conformance 4/4, MCP server 4/4 and ratchet passed. Full 697 and compact <=450 o200k_base tokens.

## Risks

Protect callable inputs and tool visibility with MCP tests.

## Out of scope

Changing tool execution or publishing a release.

## Notes

Aaron approved “Proceed immediately with implementation and verification of Era 9 Phase 2 (v8.2) — Cache-Stable Discovery”.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
