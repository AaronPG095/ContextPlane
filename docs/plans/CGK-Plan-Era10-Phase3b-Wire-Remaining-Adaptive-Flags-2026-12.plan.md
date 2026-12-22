---
title: Plan - Fix: Era10 Phase3b Wire Remaining Adaptive Flags
ticket: local://CGK:CGK-Plan-Era10-Phase3b-Wire-Remaining-Adaptive-Flags-2026-12
status: in-progress
priority: high
state: 
due: 
appetite: S
version: 9.2.1
impact: patch
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase3b-Wire-Remaining-Adaptive-Flags-2026-12
agent: Codex
branch: fix/v9.2.1-wire-remaining-adaptive-flags
worktree: Context-Gatekeeper-MCP
startedAt: 2026-12-22
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: subagent-610594d2
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: cb441a2b202a3c68310070b30f29c1dc008ae8d9c904b5d3ec82cbdc801bc267
---
# Era10 Phase3b Wire Remaining Adaptive Flags

## Summary

Consume the remaining three `adaptivePolicy.config` flags (`incrementalIndexing`, `boundedHybridRetrieval`, `structuralEvidenceCompression`) in live runtime paths without regressing literal `run_compact` delivery or tool-schema budgets, clearing the last P1 finding from the Era 10 M1 re-audit.

## Context

The fresh `gpt-6.3-astra` `repo-health` re-audit at `80b72d4` returned **YELLOW (0 P0, 1 P1, 0 P2)**. Four of five prior findings are fixed; only the three remaining adaptive flags lacked runtime consumers.

## Open questions

None

## Acceptance criteria

- [x] AC1: All six `adaptivePolicy.config` flags (`incrementalIndexing`, `boundedHybridRetrieval`, `structuralEvidenceCompression`, `adaptiveNavigation`, `scopedFederation`, `coordinatedWorkingSets`) are consumed at runtime with zero P0 regression (default `run_compact` remains 100% literal unless explicitly opted in AND policy allows compression) and tool-schema budgets remain <= 700 / <= 450 tokens. Targeted tests + typecheck + ratchet pass. Version bumped to 9.2.1. verified: 49/49 targeted tests including all six adaptive flags, literal evidence and schema budgets; typecheck passed; ratchet 11/11 passed; version 9.2.1

## Steps

- [x] Wire incrementalIndexing, boundedHybridRetrieval, and structuralEvidenceCompression into runtime paths, add tests, bump version to 9.2.1, and verify (AC1) verified: npm run typecheck passed; 49/49 targeted tests passed (adaptive-default, structural-evidence, conformance, mcp-server); ratchet 11/11 passed; full/compact budgets pass; version 9.2.1

## Risks

Auto-enabling lossy/dictionary compression in default `run_compact` would re-introduce the P0 literal reconstruction regression. Keep literal delivery as the default and gate explicit `compressEvidence` / opt-in calls on `adaptive.structuralEvidenceCompression`.

## Out of scope

Era 10 Milestones 2–3 (locked pending the fresh GREEN re-audit).

## Notes

Aaron approved looping through all remaining Era 10 work via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-22 17:54 UTC, Gemini (review: pass): Independent read-only review passed: all 6 adaptive flags wired at runtime, default run_compact stays 100% literal, opt-in compression lossless, full (699<=700) & compact (443<=450) schema budgets pass, 49/49 tests and typecheck passed [reviewer: subagent-610594d2]
