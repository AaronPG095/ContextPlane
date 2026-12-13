---
title: Plan - Feature: Era4 Navigation Benchmark
ticket: local://CGK:CGK-Plan-Era4-Navigation-Benchmark-2026-12
status: in-progress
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
branch: codex/era4-navigation-benchmark
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-13
---
# Era4 Navigation Benchmark

## Summary

Add repeatable stage timings and correctness checks for workspace navigation.

## Context

See architecture blueprint: `docs/architecture/CGK-Blueprint-Era4-Context-Retrieval.md`

## Open questions

None

## Acceptance criteria

- [x] AC1: Cold, warm, reopened, edited and watcher fallback cases report sample counts, p50, p95 and stable digests. Verify targets, freshness, privacy, tests and 3.1.0 packaging.

## Steps

- [x] Add repeatable stage timings and correctness checks for workspace navigation. (AC1)

## Risks

Avoid double-counting stages or changing response bytes. Treat timings as observations.

## Out of scope

Optimizations and new caches.

## Notes

Aaron approved "Approved. Update the roadmap and then Loop through milestone one" and "Approved + merge for the roadmap and Milestone 1".

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-13: Baseline `npm run bench:nav` (v3.1.0): cold p50=1131.64ms (index=593.38ms, git=523.01ms), warm p50=509.29ms / p95=678.30ms (git=351.06ms, index=156.21ms), reopened p50=489.77ms, edited p50=351.17ms, watcher_fallback p50=352.51ms. Digests: 8b574d922bd9 (cold/warm/reopened), 9960a80cadb8 (edited/watcher_fallback).
