---
title: Plan - Feature: Era4 Navigation Benchmark
ticket: local://CGK:CGK-Plan-Era4-Navigation-Benchmark-2026-12
status: planned
priority: 
state: 
due: 
appetite: 
version: 3.1
impact: minor
dependsOn: 
blueprint: docs/architecture/CGK-Blueprint-Era4-Context-Retrieval.md
devTicketKey: CGK:CGK-Plan-Era4-Navigation-Benchmark-2026-12
agent: Codex
---
# Era4 Navigation Benchmark

## Summary

Add repeatable stage timings and correctness checks for workspace navigation.

## Context

See architecture blueprint: `docs/architecture/CGK-Blueprint-Era4-Context-Retrieval.md`

## Open questions

None

## Acceptance criteria

- [ ] AC1: Cold, warm, reopened, edited and watcher fallback cases report sample counts, p50, p95 and stable digests. Verify targets, freshness, privacy, tests and 3.1.0 packaging.

## Steps

- [ ] Add repeatable stage timings and correctness checks for workspace navigation. (AC1)

## Risks

Avoid double-counting stages or changing response bytes. Treat timings as observations.

## Out of scope

Optimizations and new caches.

## Notes

Aaron approved "Approved. Update the roadmap and then Loop through milestone one" and "Approved + merge for the roadmap and Milestone 1".

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
