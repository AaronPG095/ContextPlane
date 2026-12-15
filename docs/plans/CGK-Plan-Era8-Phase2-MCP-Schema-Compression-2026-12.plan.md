---
title: Plan - Feature: Era8 Phase2 MCP Schema Compression
ticket: local://CGK:CGK-Plan-Era8-Phase2-MCP-Schema-Compression-2026-12
status: planned
priority: 
state: 
due: 
appetite: 
version: 7.2.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era8-Phase2-MCP-Schema-Compression-2026-12
agent: Codex
---
# Era8 Phase2 MCP Schema Compression

## Summary

Compress the default MCP catalog. Verify compact compatibility.

## Context

src/server.ts:144 builds schemas. test/conformance.test.ts:56 caps the catalog at 899 tokens.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Full uses at most 780 o200k_base tokens with unchanged parameters and compact parity checks.

## Steps

- [ ] Compress schemas and test catalog parity and size, update manifests and roadmap and verify with typecheck, conformance and ratchet (AC1)

## Risks

Schema drift could break calls. Compare shared schemas and exercise transports.

## Out of scope

Changing the default profile or tool handlers.

## Notes

Aaron approved "Proceed immediately with implementation and verification of Era 8 Phase 2 (v7.2) — MCP Schema Compression:"

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
