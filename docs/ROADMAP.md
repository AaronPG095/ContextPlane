# CGK Product & Release Roadmap

Canonical milestone roadmap for ContextPlane. Shipped eras prior to Era 9 Milestone 1 live in [ROADMAP-ARCHIVE.md](archive/ROADMAP-ARCHIVE.md).

## Current Status

- **Latest shipped:** v8.7 (Era 9 Milestone 2 — Incremental Workspace & Bounded Precision; pending npm releases `6.0.0`, `7.0.0`, `8.0.0`; latest git tag `v0.9.0`).
- **Next milestone:** v8.8–v9.0 (Era 9 Milestone 3 — Federated Workspace Intelligence).

## Active Milestone

### v8.4–v8.7 — Incremental Workspace & Bounded Precision (Era 9 Milestone 2)
- [ ] Era9 Phase9 Coordinated Agent Working Sets *(in progress)* — `docs/plans/CGK-Plan-Era9-Phase9-Coordinated-Agent-Working-Sets-2026-12.plan.md`
- [ ] Era9 Phase8 Scoped Repository Federation *(in progress)* — `docs/plans/CGK-Plan-Era9-Phase8-Scoped-Repository-Federation-2026-12.plan.md`
- [x] Era9 Phase7 Adaptive Multi-Step Navigation — `docs/plans/CGK-Plan-Era9-Phase7-Adaptive-Multi-Step-Navigation-2026-12.plan.md`

- [x] ADW Universal Workflow Sync — `docs/plans/CGK-Plan-ADW-Universal-Workflow-Sync-2026-12.plan.md`
- **Status:** Shipped
- **Goal:** Add warm-start incremental workspace indexing, bounded hybrid retrieval, structural evidence compression, and adaptive multi-step navigation.
- **Done when:** Hybrid p95 latency drops >= 60%, nDCG@5 improves >= 15%, response tokens drop >= 35%, and MCP round trips drop >= 30% in task evals.
- **Depends on:** v8.1–v8.3 (Era 9 Milestone 1)
- [ ] **Next CI fix:** Fix pre-existing `test/telemetry-flow.test.ts:104` failure on Node 22 (`baselineTokens` expects `2.5` from `chars/4`, receives `6`; failing on `main` since #117, passing on Node 22.5.0) *(no plan yet)*
- [x] Phase 4 (v8.4) — Incremental Workspace Indexing: warm-start dirty-journal indexing and selective dependency invalidation — `docs/plans/CGK-Plan-Era9-Phase4-Incremental-Workspace-Indexing-2026-12.plan.md`
- [x] Phase 5 (v8.5) — Bounded Hybrid Retrieval: indexed semantic candidates and bounded RRF windows — `docs/plans/CGK-Plan-Era9-Phase5-Bounded-Hybrid-Retrieval-2026-12.plan.md`
- [x] Phase 6 (v8.6) — Structural Evidence Compression: compress repeated paths, diagnostics, and stack traces with recoverable references — `docs/plans/CGK-Plan-Era9-Phase6-Structural-Evidence-Compression-2026-12.plan.md`
- [x] Phase 7 (v8.7) — Adaptive Multi-Step Navigation: strategy selection using intent, confidence, and remaining budget — `docs/plans/CGK-Plan-Era9-Phase7-Adaptive-Multi-Step-Navigation-2026-12.plan.md`
- [x] Canonical Roadmap Migration — `docs/plans/CGK-Plan-Canonical-Roadmap-Migration-2026-12.plan.md`

## Upcoming Milestones

### v8.8–v9.0 — Federated Workspace Intelligence (Era 9 Milestone 3)
- **Status:** Planned
- **Goal:** Support scoped repository federation, coordinated agent working sets, and benchmark-gated default rollout of the adaptive workspace engine.
- **Depends on:** v8.4–v8.7
- **Done when:** Weighted session token cost drops >= 45% and warm navigation p95 drops >= 50% with zero regression.
- [x] Phase 8 (v8.8) — Scoped Repository Federation: explicit root manifests, repo-qualified evidence IDs, and optional SCIP enrichment.
- [x] Phase 9 (v8.9) — Coordinated Agent Working Sets: shared validated evidence metadata, lease-aware handoffs, >= 40% lower duplicate retrieval tokens across 3 agents.
- [ ] Phase 10 (v9.0) — Adaptive Workspace Engine Default

## Recently Shipped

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
