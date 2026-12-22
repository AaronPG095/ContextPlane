# CGK Product & Release Roadmap

Canonical milestone roadmap for ContextPlane. Shipped eras prior to Era 9 Milestone 1 live in [ROADMAP-ARCHIVE.md](archive/ROADMAP-ARCHIVE.md).

## Current Status

- **Latest shipped:** v9.6.0 (Era 10 Milestone 2 — Reliability, Parity & Evals; `contextplane@9.0.0` published on npm; latest git tag `v0.9.0`).

## Active Milestone

### v9.7–v10.0 — Scale, Autonomy & v10.0 Release (Era 10 Milestone 3)
- **Status:** In Progress
- **Goal:** Validate 10x corpus scaling, randomized lease coordination, and v10.0 release qualification.
- **Done when:** 10x corpus warm-query p95 <= 2x baseline with identical results, 1,000 randomized lease transitions with zero double ownership, stale reuse, or cross-repo leakage, and 3 consecutive clean verification runs with all prior gates retained, a fresh GREEN re-audit, and zero blockers.
- **Depends on:** v9.3–v9.6
- [x] Phase 8 (v9.7) — Indexing & symbol-store scaling (`src/ast/indexer.ts`): at 10x corpus size, warm-query p95 <= 2x baseline with identical expected results. [plan](plans/CGK-Plan-Era10-Phase8-Indexing-Symbol-Scaling-2026-12.plan.md).
- [x] Phase 9 (v9.8–v9.9) — Randomized lease & federation hardening: 1,000 randomized lease transitions with zero double ownership, stale reuse, or cross-repo leakage. [plan](plans/CGK-Plan-Era10-Phase9-Lease-Federation-Hardening-2026-12.plan.md).
- [ ] Phase 10 (v10.0) — Release qualification: 3 consecutive clean verification runs, all prior gates retained, fresh GREEN re-audit, zero blockers. *(no plan yet)*

## Upcoming Milestones

- None currently planned.

## Recently Shipped

### v9.3–v9.6 — Reliability, Parity & Evals (Era 10 Milestone 2)
- **Status:** Shipped
- **Goal:** Lock determinism, incremental graph correctness, MCP/CLI semantic parity, and retrieval evaluation regressions.
- **Done when:** 10-run replay equivalence, 100-sequence incremental vs clean rebuild parity, MCP/CLI shared fixture parity, and zero retrieval/task eval regressions all pass.
- **Depends on:** v9.0.1–v9.2.2 (GREEN re-audit passed at `78499bb`)
- [x] Phase 4 (v9.3) — Deterministic replay fixtures (`test/replay-fixtures.test.ts`): 100% normalized output equivalence across 10 repeated runs. [plan](plans/CGK-Plan-Era10-Phase4-Deterministic-Replay-Fixtures-2026-12.plan.md).
- [x] Phase 5 (v9.4) — Incremental graph invalidation (`src/store/symbols.ts`): incremental vs clean rebuild identical across 100 edit/rename/delete sequences. [plan](plans/CGK-Plan-Era10-Phase5-Incremental-Graph-Invalidation-2026-12.plan.md).
- [x] Phase 6 (v9.5) — MCP & CLI semantic parity (`src/server.ts`, `src/cli.ts`): 100% parity across shared command fixtures (errors & continuation). [plan](plans/CGK-Plan-Era10-Phase6-MCP-CLI-Semantic-Parity-2026-12.plan.md).
- [x] Phase 7 (v9.6) — Retrieval & task eval ratchet (`test/search-eval.test.ts`, `test/task-eval.test.ts`): zero retrieval-quality regressions while retaining M1 thresholds. [plan](plans/CGK-Plan-Era10-Phase7-Retrieval-Task-Eval-Ratchet-2026-12.plan.md).

### v9.0.1–v9.2.2 — Stabilization & Live Wiring (Era 10 Milestone 1)
- **Status:** Shipped
- **Goal:** Clear all Era 9 audit findings (1 P0, 3 P1, 1 P2) by restoring exact query evidence reconstruction, wiring scoped federation and working sets into live MCP/CLI paths, activating runtime consumption of `adaptive-default.ts`, and fixing `adw roadmap status` detection.
- **Done when:** All 5 audit findings are closed and a fresh full-repo `repo-health` re-audit on clean `HEAD` returns **GREEN (0 P0, 0 P1)** (passed at `78499bb`).
- [x] Phase 1 (v9.0.1) — Restore exact query evidence reconstruction in `run-compact.ts` & `structural-evidence.ts`: 100% exact reconstruction across repeated evidence, truncation, and continuation fixtures; [plan](plans/CGK-Plan-Era10-Phase1-Evidence-Integrity-2026-12.plan.md).
- [x] Phase 2 (v9.1) — Wire `scoped-manifest.ts` and `working-sets.ts` into live MCP & CLI: both transports exercise scoped retrieval, lease handoff, and reuse; zero scope escapes, stale reuse, or conflicting ownership. [plan](plans/CGK-Plan-Era10-Phase2-Live-Federation-Working-Sets-2026-12.plan.md).
- [x] Phase 3 (v9.2) — Runtime consumption of `adaptive-default.ts` & roadmap status hygiene: >= 45% weighted session token reduction, >= 50% warm-nav p95 reduction, zero regressions; missing/failed metrics fall back to baseline. [plan](plans/CGK-Plan-Era10-Phase3-Runtime-Adaptive-Defaults-2026-12.plan.md).
- [x] Phase 3b (v9.2.1) — Wire remaining adaptive flags. [plan](plans/CGK-Plan-Era10-Phase3b-Wire-Remaining-Adaptive-Flags-2026-12.plan.md).
- [x] Phase 3c (v9.2.2) — Fix task evaluation and bounded capture RSS CI blockers. [plan](plans/CGK-Plan-Era10-Phase3c-CI-Green-Blockers-2026-12.plan.md).

### v8.8–v9.0 — Federated Workspace Intelligence (Era 9 Milestone 3)
- **Status:** Shipped
- **Goal:** Support scoped repository federation, coordinated agent working sets, and benchmark-gated default rollout of the adaptive workspace engine.
- **Depends on:** v8.4–v8.7
- **Done when:** Weighted session token cost drops >= 45% and warm navigation p95 drops >= 50% with zero regression.
- [x] Phase 8 (v8.8) — Scoped Repository Federation: explicit root manifests, repo-qualified evidence IDs, and optional SCIP enrichment.
- [x] Phase 9 (v8.9) — Coordinated Agent Working Sets: shared validated evidence metadata, lease-aware handoffs, >= 40% lower duplicate retrieval tokens across 3 agents.
- [x] Phase 10 (v9.0) — Adaptive Workspace Engine Default — `docs/plans/CGK-Plan-Era9-Phase10-Adaptive-Workspace-Engine-Default-2026-12.plan.md`

### v8.4–v8.7 — Incremental Workspace & Bounded Precision (Era 9 Milestone 2)
- **Status:** Shipped
- **Goal:** Add warm-start incremental workspace indexing, bounded hybrid retrieval, structural evidence compression, and adaptive multi-step navigation.
- **Done when:** Hybrid p95 latency drops >= 60%, nDCG@5 improves >= 15%, response tokens drop >= 35%, and MCP round trips drop >= 30% in task evals.
- **Depends on:** v8.1–v8.3 (Era 9 Milestone 1)
- [x] **CI fix:** Updated `test/telemetry-flow.test.ts` to assert exact `o200k_base` `countTelemetryTokens` values instead of legacy `chars/4` estimates.
- [x] Phase 4 (v8.4) — Incremental Workspace Indexing: warm-start dirty-journal indexing and selective dependency invalidation — `docs/plans/CGK-Plan-Era9-Phase4-Incremental-Workspace-Indexing-2026-12.plan.md`
- [x] Phase 5 (v8.5) — Bounded Hybrid Retrieval: indexed semantic candidates and bounded RRF windows — `docs/plans/CGK-Plan-Era9-Phase5-Bounded-Hybrid-Retrieval-2026-12.plan.md`
- [x] Phase 6 (v8.6) — Structural Evidence Compression: compress repeated paths, diagnostics, and stack traces with recoverable references — `docs/plans/CGK-Plan-Era9-Phase6-Structural-Evidence-Compression-2026-12.plan.md`
- [x] Phase 7 (v8.7) — Adaptive Multi-Step Navigation: strategy selection using intent, confidence, and remaining budget — `docs/plans/CGK-Plan-Era9-Phase7-Adaptive-Multi-Step-Navigation-2026-12.plan.md`
- [x] Canonical Roadmap Migration — `docs/plans/CGK-Plan-Canonical-Roadmap-Migration-2026-12.plan.md`
- [x] ADW Universal Workflow Sync — `docs/plans/CGK-Plan-ADW-Universal-Workflow-Sync-2026-12.plan.md`

### v8.1–v8.3 — Measurement, Stability & Warm Continuity (Era 9 Milestone 1)
- **Status:** Shipped
- [x] Phase 1 (v8.1) — Session Evaluation & Ratchet ([PR #119](https://github.com/AaronPG095/ContextPlane/pull/119)).
- [x] Phase 2 (v8.2) — Cache-Stable Discovery ([PR #120](https://github.com/AaronPG095/ContextPlane/pull/120)).
- [x] Phase 3 (v8.3) — Persistent Live Continuity ([PR #121](https://github.com/AaronPG095/ContextPlane/pull/121)).

### v7.1–v8.0 — Production Context Engine (Era 8)
- **Status:** Shipped
- [x] Phases 1–10 delivered calibrated `o200k_base` accounting, schema compression, live engine wiring, SQLite receipts, budget-aware tooling, outcome-driven planning, swarm coordination, and default transition. See [ROADMAP-ARCHIVE.md](archive/ROADMAP-ARCHIVE.md).

## Backlog (Unassigned)

- [ ] Publish pending npm releases: `contextplane@6.0.0`, `contextplane@7.0.0`, and `contextplane@8.0.0`.
- [ ] Reconcile historical unarchived plans in `docs/plans/` against merged PRs.

## Standing Principles

- **Deterministic Outputs:** Keep `AGENTS.md`, tool schemas (under `900` `o200k_base` tokens), and `repo_map` output strictly deterministic (no volatile timestamps) to maximize LLM prompt-cache hit rates.
- **Compact Plain-Text Tool Formats:** Return terse line-oriented output (`file:L5 | snippet`) rather than indented JSON.
- **Model Tiering & Milestone Compaction:** Isolate noisy audits/reviews in lighter-model subagents and use `ticket.mjs handoff` + `/compact` between milestones.
