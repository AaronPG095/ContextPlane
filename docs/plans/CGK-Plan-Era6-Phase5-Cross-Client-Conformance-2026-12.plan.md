---
title: Plan - Feature: Era6 Phase5 Cross Client Conformance
ticket: local://CGK:CGK-Plan-Era6-Phase5-Cross-Client-Conformance-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 5.5.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era6-Phase5-Cross-Client-Conformance-2026-12
agent: Codex
branch: feat/v5.5-cross-client-conformance
worktree: cgk55-91fd2716-94e0-4ca5-85ed-e0bdbe4218b6
startedAt: 2026-12-13
---
# Era6 Phase5 Cross Client Conformance

## Summary

Exercise one TypeScript workspace through CLI, stdio and HTTP. Guard the MCP catalog size.

## Context

src/cli.ts:51 exposes impact. test/http.test.ts:11 uses loopback HTTP and ephemeral storage.

## Open questions

None

## Acceptance criteria

- [x] AC1: CLI caller evidence agrees with both MCP transports, navigation outputs match and tools/list stays below 900 o200k_base tokens. verified(test): npm run typecheck passed and npx vitest run test/conformance.test.ts passed 3/3 including catalog budget and CLI impact
- [x] AC2: Both manifests report 5.5.0, Phase 5 is checked and typecheck and conformance tests pass. verified(test): npm run typecheck passed and npx vitest run test/conformance.test.ts passed 3/3 including catalog budget and CLI impact

## Steps

- [x] Exercise shared scenarios and compare tool lists (AC1) verified(test): npm run typecheck passed and npx vitest run test/conformance.test.ts passed 3/3 including catalog budget and CLI impact
- [x] Update release metadata and verify (AC2) verified(test): npm run typecheck passed and npx vitest run test/conformance.test.ts passed 3/3 including catalog budget and CLI impact

## Risks

Guard against matching empty results with fixture-specific assertions.

## Out of scope

Adding new CLI commands or merging.

## Notes

> Approved. Skip 'adw prime' and proceed immediately with implementation and verification of Era 6 Phase 5 (v5.5) — Cross-Client Conformance:

## Progress log
