---
title: Plan - Feature: Era7 Phase2 MCP Catalog Optimization
ticket: local://CGK:CGK-Plan-Era7-Phase2-MCP-Catalog-Optimization-2026-12
status: planned
priority: 
state: 
due: 
appetite: 
version: 6.2.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era7-Phase2-MCP-Catalog-Optimization-2026-12
agent: Codex
---
# Era7 Phase2 MCP Catalog Optimization

## Summary

Offer smaller MCP catalogs to reduce startup cost. Preserve full by default.

## Context

src/server.ts:114 registers each session. test/conformance.test.ts:48 measures default transport catalogs.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Profiles shrink progressively below 900 o200k_base tokens and release metadata reflects v6.2.0.

## Steps

- [ ] Implement profiles, test catalogs, update release metadata and run typecheck, conformance and ratchet. (AC1)

## Risks

Check exposed names and hidden calls to prevent profile leaks.

## Out of scope

Transport flags and deployment.

## Notes

Aaron approved "Approved. Skip 'adw prime'. Proceed immediately with implementation and verification of Era 7 Phase 2 (v6.2) — MCP Catalog Optimization:"

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
