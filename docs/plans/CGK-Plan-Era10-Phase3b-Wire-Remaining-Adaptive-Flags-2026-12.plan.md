---
title: Plan - Fix: Era10 Phase3b Wire Remaining Adaptive Flags
ticket: local://CGK:CGK-Plan-Era10-Phase3b-Wire-Remaining-Adaptive-Flags-2026-12
status: planned
priority: high
state: 
due: 
appetite: S
version: 9.2.1
impact: patch
dependsOn: 
devTicketKey: CGK:CGK-Plan-Era10-Phase3b-Wire-Remaining-Adaptive-Flags-2026-12
agent: Codex
---
# Era10 Phase3b Wire Remaining Adaptive Flags

## Summary

Consume the remaining three `adaptivePolicy.config` flags (`incrementalIndexing`, `boundedHybridRetrieval`, `structuralEvidenceCompression`) in live runtime paths without regressing literal `run_compact` delivery or tool-schema budgets, clearing the last P1 finding from the Era 10 M1 re-audit.

## Context

The fresh `gpt-6.3-astra` `repo-health` re-audit at `80b72d4` returned **YELLOW (0 P0, 1 P1, 0 P2)**. Four of five prior findings are fixed; only the three remaining adaptive flags lacked runtime consumers.

## Open questions

None

## Acceptance criteria

- [ ] AC1: All six `adaptivePolicy.config` flags (`incrementalIndexing`, `boundedHybridRetrieval`, `structuralEvidenceCompression`, `adaptiveNavigation`, `scopedFederation`, `coordinatedWorkingSets`) are consumed at runtime with zero P0 regression (default `run_compact` remains 100% literal unless explicitly opted in AND policy allows compression) and tool-schema budgets remain <= 700 / <= 450 tokens. Targeted tests + typecheck + ratchet pass. Version bumped to 9.2.1.

## Steps

- [ ] Wire incrementalIndexing, boundedHybridRetrieval, and structuralEvidenceCompression into runtime paths, add tests, bump version to 9.2.1, and verify (AC1)

## Risks

Auto-enabling lossy/dictionary compression in default `run_compact` would re-introduce the P0 literal reconstruction regression. Keep literal delivery as the default and gate explicit `compressEvidence` / opt-in calls on `adaptive.structuralEvidenceCompression`.

## Out of scope

Era 10 Milestones 2–3 (locked pending the fresh GREEN re-audit).

## Notes

Aaron approved looping through all remaining Era 10 work via `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
