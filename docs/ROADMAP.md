# CGK Product & Release Roadmap

Canonical milestone roadmap for ContextPlane. Shipped eras prior to Era 9 Milestone 1 live in [ROADMAP-ARCHIVE.md](archive/ROADMAP-ARCHIVE.md).

## Current Status

- **Latest shipped:** v11.3 (Unified Ledger Emission & Escaped-Defect Post-Mortem). Fresh GREEN re-audit pending (0 P0, 0 P1 required).

## Active Milestone
- None currently active.

## Upcoming Milestones

- None currently planned.

## Recently Shipped

### v11.3 — Unified Ledger Emission & Escaped-Defect Post-Mortem *(System Radar, `2027-01-02`)*
- **Status:** Shipped
- **Plan:** [v11.3](plans/CGK-Plan-v11-3-Unified-Ledger-Emission-And-Postmortem-2027-01.plan.md)
- **Goal:** Verify/emit redacted `context-plane` events into `.adw/events.jsonl` so ADW's unified ledger records real cross-tool provenance, and complete the post-mortem for the recent escaped defect (`CGK-Plan-Fix-V1-1-To-V1-5-Review-Findings-2026-12` → `typescript-bindings.ts`, `symbols.ts`, `+0.2d`).
- **Depends on:** v11.2
- **Done when:** At least one verified session emits redacted `context-plane` ledger events consumable by `adw stats --ledger`, and the escaped-defect post-mortem records either a regression test or documented non-defect classification.
- [x] Verify and wire redacted `context-plane` event emission to `.adw/events.jsonl` (coordinate contract with `AI-Dev-Workflow` `13.3.0`).
- [x] Post-mortem recent `typescript-bindings.ts` / `symbols.ts` escaped defect (`CGK-Plan-Fix-V1-1-To-V1-5-Review-Findings-2026-12`).

### v11.0–v11.2 — Cross-Platform CI & Runtime Truth (Era 12 Milestone 1)
- **Status:** Shipped
- **Goal:** Restore genuinely GREEN 4/4 GitHub Actions CI across Windows/Ubuntu and supported Node versions by reconciling the Node SQLite FTS5 floor, fixing POSIX backslash path assertions and Ubuntu integration timeouts, and resolving ADW PR workflow eligibility.
- **Done when:** All 4/4 CI matrix jobs (Windows + Ubuntu × minimum supported Node + Node 22) pass, PR Plan check passes, 11/11 ratchets and tarball smoke pass, and a fresh full-repo `repo-health` re-audit returns **GREEN (0 P0, 0 P1)**.
- [x] Phase 1 (v11.0) — Raise the minimum Node.js version to 22.16.0 in package metadata and CI, and report missing SQLite FTS5 support with upgrade instructions. [plan](plans/CGK-Plan-Era12-Phase1-Node-FTS5-Runtime-Floor-2026-12.plan.md).
- [x] Phase 2 (v11.1) — Platform correctness: fixed three Ubuntu path assertions while preserving POSIX backslash filenames and extended two integration test timeouts to 20 seconds. [Plan](plans/CGK-Plan-Era12-Phase2-Ubuntu-Paths-And-Timeouts-2026-12.plan.md)
- [x] Phase 3 (v11.2) ? Allow for peak RSS variance in the Linux CI capture benchmark. [plan](plans/CGK-Plan-Era12-Phase3-Restore-CI-Green-2026-12.plan.md).

### v10.7–v10.9 — Performance, Lifecycle & Fresh GREEN Gate (Era 11 Milestone 3)
- **Status:** Shipped
- **Goal:** Improve indexing and session performance, bound resource use, and resolve AST and integration defects.
- **Done when:** Phases 7–9 pass regression checks, documentation matches the release, qualification passes, and a fresh audit reports zero P0 and P1 findings.
- **Depends on:** v10.4–v10.6
- [x] Phase 7 (v10.7) — Indexing, DB & session performance: batch N+1 temporal queries (`P2-01`), fix `artifact_lines`/`symbols(parent_id)` indexes (`P2-02`), scope single-file rebinding (`P2-03`), lazy semantic FTS (`P2-04`), bound evidence/lease/daemon state (`P1-20`, `P2-05`, `P2-06`). [plan](plans/CGK-Plan-Era11-Phase7-Indexing-DB-Session-Perf-2026-12.plan.md).
- [x] Phase 8 (v10.8) — AST, telemetry & integration drift: fix TS `scopedOnly` type refs (`P1-02`), `.gitignore` compiler (`P1-04`), deletion-only caller invalidation (`P1-05`), watch-mode `incrementalIndexing` (`P1-06`), POSIX backslash paths (`P1-07`), `session-state` ordering/types (`P2-07`), batch telemetry (`P2-08`), ledger label (`P2-09`), markdown fences (`P2-10`), and proxy collapse wiring/cleanup (`P2-11`). [plan](plans/CGK-Plan-Era11-Phase8-AST-Telemetry-Integration-Drift-2026-12.plan.md).
- [x] Phase 9 (v10.9) — Reconcile architecture and roadmap documentation and bump the package version. [plan](plans/CGK-Plan-Era11-Phase9-Docs-Reconcile-Green-Gate-2026-12.plan.md).

### v10.4–v10.6 — Trustworthy Evals, Pagination & Workflows (Era 11 Milestone 2)
- **Status:** Shipped
- **Goal:** Close pagination, response-budget, benchmark-integrity, workflow, and Node.js runtime-floor defects.
- **Done when:** Phases 4–6 pass regression checks for pagination, response budgets, benchmark accuracy, and the supported Node.js runtime. CI and local qualification pass on a clean build.
- **Depends on:** v10.1–v10.3
- [x] Phase 4 (v10.4) — Compaction, pagination & budget integrity: fix 50-match silent cap (`P1-09`), delta comparison (`P1-10`), short-output omission (`P1-11`), 1 MB generic diagnostic blowup (`P1-12`), `evidence_set` `maxChars` (`P1-13`), outline/refs budgets (`P1-14`), and batch footer preservation (`P1-15`). [plan](plans/CGK-Plan-Era11-Phase4-Compaction-Pagination-Budgets-2026-12.plan.md).
- [x] Phase 5 (v10.5) — Trustworthy benchmarks & runtime floor (P1-21, P1-22, P1-23). [plan](plans/CGK-Plan-Era11-Phase5-Trustworthy-Evals-Runtime-Floor-2026-12.plan.md).
- [x] Phase 6 (v10.6) — Unified qualification, workflows & clean build: align `package.json`/`ci.yml`/`smoke-tarball.mjs`, fix absent `scripts/ticket.mjs`/`scripts/sync.mjs` refs in `.github/workflows/ticket-done.yml`, `scripts/sync-repos.ps1`, `scripts/hooks/adw-hook.mjs`, add test typecheck (`P2-12`), and clean `dist/` staging (`P2-13`). [plan](plans/CGK-Plan-Era11-Phase6-Qualification-Workflows-Build-2026-12.plan.md).

### v10.1–v10.3 — Data Safety, Security & Evidence Integrity (Era 11 Milestone 1)
- **Status:** Shipped
- **Goal:** Eliminate all 5 P0 blockers (`stdio-bench.ts`, unsafe cache pruning, SCIP-only edit spans, unauthenticated remote HTTP, evidence snapshot collisions) and critical write/transport/lifecycle P1s.
- **Done when:** All 5 P0s and P1 write/transport/lifecycle defects are closed with non-misleading regression tests and green CI benchmarks.
- [x] Phase 1 (v10.1) — Data safety & write integrity: fix cache pruning (`P0-01`), SCIP-only edit spans (`P0-02`), Go multi-var & ambiguous `edit_symbol` (`P1-01`, `P1-03`), and symlink-safe reads (`P1-08`). [plan](plans/CGK-Plan-Era11-Phase1-Data-Safety-Write-Integrity-2026-12.plan.md).
- [x] Phase 2 (v10.2) — Transport, hook & lifecycle boundaries: enforce remote HTTP auth/host policy (`P0-03`), POSIX process-group `killTree` (`P1-16`), hook permission separation (`P1-17`), strict `--tool-profile` validation (`P1-18`), WAL `busy_timeout` order (`P1-19`), and `hono` security bump. [Plan](plans/CGK-Plan-Era11-Phase2-Transport-Hook-Lifecycle-2026-12.plan.md)
- [x] Phase 3 (v10.3) — Evidence reconstruction & stdio benchmark: fix same-range evidence snapshot collisions (`P0-04`) and `benchmarks/stdio-bench.ts` `isError: true` handling. [plan](plans/CGK-Plan-Era11-Phase3-Evidence-And-Stdio-Bench-2026-12.plan.md).

### v9.7–v10.0 — Scale, Autonomy & v10.0 Release (Era 10 Milestone 3)
- **Status:** Shipped
- **Goal:** Validate 10x corpus scaling, randomized lease coordination, and v10.0 release qualification.
- **Done when:** 10x corpus warm-query p95 <= 2x baseline with identical results, 1,000 randomized lease transitions with zero double ownership, stale reuse, or cross-repo leakage, and 3 consecutive clean verification runs with all prior gates retained, a fresh GREEN re-audit, and zero blockers.
- **Depends on:** v9.3–v9.6
- [x] Phase 8 (v9.7) — Indexing & symbol-store scaling (`src/ast/indexer.ts`): at 10x corpus size, warm-query p95 <= 2x baseline with identical expected results. [plan](plans/CGK-Plan-Era10-Phase8-Indexing-Symbol-Scaling-2026-12.plan.md).
- [x] Phase 9 (v9.8–v9.9) — Randomized lease & federation hardening: 1,000 randomized lease transitions with zero double ownership, stale reuse, or cross-repo leakage. [plan](plans/CGK-Plan-Era10-Phase9-Lease-Federation-Hardening-2026-12.plan.md).
- [x] Phase 10 (v10.0) — Release qualification: 3 consecutive clean verification runs, all prior gates retained, fresh GREEN re-audit, zero blockers. [plan](plans/CGK-Plan-Era10-Phase10-v10-0-Release-Qualification-2026-12.plan.md).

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

- [ ] Verify npm publication status and publish any missing historical releases for `contextplane@6.0.0`, `contextplane@7.0.0`, and `contextplane@8.0.0`.
- [ ] Reconcile historical plan statuses in `docs/plans/` against merged PRs before archiving.

## Standing Principles

- **Deterministic Outputs:** Keep `AGENTS.md`, tool schemas (under `900` `o200k_base` tokens), and `repo_map` output strictly deterministic (no volatile timestamps) to maximize LLM prompt-cache hit rates.
- **Compact Plain-Text Tool Formats:** Return terse line-oriented output (`file:L5 | snippet`) rather than indented JSON.
- **Model Tiering & Milestone Compaction:** Isolate noisy audits/reviews in lighter-model subagents and use `ticket.mjs handoff` + `/compact` between milestones.
