---
title: Plan - Feature: Era7 Phase10 Unified Context Engine
ticket: local://CGK:CGK-Plan-Era7-Phase10-Unified-Context-Engine-2026-12
status: planned
priority: 
state: 
due: 
appetite: 
version: 7.0.0
impact: major
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era7-Phase10-Unified-Context-Engine-2026-12
agent: Codex
---
# Era7 Phase10 Unified Context Engine

## Summary

Combine the Era 7 modules in one API. Gate default adoption on benchmarks.

## Context

docs/ROADMAP.md:177 calls for a unified engine using the existing task allocator and evidence stores.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Test unified assembly, delta delivery, invalidation, coordination and rollout with 7.0.0 metadata and Phase 10 checked

## Steps

- [ ] Implement the engine and tests, update release metadata and run the requested checks (AC1)

## Risks

Stale evidence could suppress delivery. Test dirty paths and recovery.

## Out of scope

Publishing and merging.

## Notes

Aaron approved "Proceed immediately with implementation and verification of Era 7 Phase 10 (v7.0) — Unified Context Engine"

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
