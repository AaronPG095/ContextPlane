# Roadmap — ContextPlane

## Completed eras (1–6)

| Era | Versions | Key deliverables |
| --- | --- | --- |
| 1 · Foundations | v0.2.0–v0.9.0 | Delta command output, exact evidence, language-specific compressors, ranked repository maps, batched symbol reads and local usage stats. |
| 1 · Release | v0.9.0–v1.0.0 | [Selective hooks and CI benchmarks](architecture/CGK-Blueprint-Recursive-Improve-Phase-2026-12.md), atomic indexing, paginated evidence and the ContextPlane npm launch. Slice 3 measured 92.6%–99.8% token savings over raw shell output. |
| 2 · [Universal context plane](architecture/CGK-Blueprint-Next-Era-Architecture-v1.1-to-v2.0.md) | v1.1–v2.0 | MCP resources and progress, shared local daemon, PageRank, multilingual call graphs, configurable compression, MCP proxy, verified edits, SCIP/LSP enrichment, hybrid search and session ledgers. |
| 3 · Federation | v2.1–v3.0 | Streamable HTTP daemon, cross-repository impact analysis, Git history and architecture notes, transactional edits with rollback, session budgets and TokenHUD integration. |
| 4 · [Navigation](architecture/CGK-Blueprint-Era4-Context-Retrieval.md) | v3.1–v3.3 | [Benchmark](architecture/CGK-Blueprint-Era4-Context-Retrieval.md#first-experiment--v31), [performance and reuse experiments](architecture/CGK-Blueprint-Era4-Context-Retrieval.md#pr-slice-breakdown) and native batch navigation. |
| 4 · Evidence | v3.4–v3.7 | Held-out search comparisons, SCIP coverage checks and bounded evidence sets spanning declarations, callers and tests. |
| 4 · Sessions | v3.8–v4.0 | Recoverable deduplication, replay fixtures and offline comparisons of retrieval policies by task and budget. |
| 5 · Integration | v4.1–v4.3 | Evidence sets, deduplication and policy selection in MCP and CLI, HTTP session expiry, shared language adapters and the v4.2 npm release. |
| 5 · Context quality | v4.4–v4.6 | Repeated-read audits (`rot`), compact session summaries (`state`) and on-demand tool schemas (`proxy --collapse`). |
| 5 · Shared queries | v4.7–v5.0 | Dependency-aware caching, shared evidence handles and edit leases, unified CI evaluations and the v5.0 npm release. |
| 6 · Reliability | v5.1–v5.3 | CI regression baselines, consistent retrieval policies and agent-specific receipts with revision-aware recovery. |
| 6 · Client parity | v5.4–v5.6 | Task cost and recovery evaluations, CLI/stdio/HTTP conformance tests and [core modularization](plans/CGK-Plan-Era6-Phase6-Core-Modularization-2026-12.plan.md). |
| 6 · Autonomy | v5.7–v6.0 | [Edit ownership and worktree isolation](plans/CGK-Plan-Era6-Phase7-Multi-Agent-Coordination-2026-12.plan.md), [shadow routing](plans/CGK-Plan-Era6-Phase8-Adaptive-Retrieval-Routing-2026-12.plan.md) and [policy promotion with rollback](plans/CGK-Plan-Era6-Phase9-Autonomous-Context-Optimization-2026-12.plan.md). |

Era 4 plans cover the [roadmap](plans/CGK-Plan-Era4-Roadmap-2026-12.plan.md), [benchmark](plans/CGK-Plan-Era4-Navigation-Benchmark-2026-12.plan.md), [optimization](plans/CGK-Plan-Era4-Navigation-Optimization-2026-12.plan.md), [reuse decision](plans/CGK-Plan-Era4-Reuse-Decision-2026-12.plan.md) and [batch pipeline](plans/CGK-Plan-Native-Navigation-Batch-Pipeline-2026-12.plan.md).

## Era 7 — Unified context engine (v6.1–v7.0)

All ten phases are complete. Default adoption depends on benchmark results.

| Milestone | Versions | Delivered |
| --- | --- | --- |
| 1 · Token efficiency | v6.1–v6.3 | [Token accounting](plans/CGK-Plan-Era7-Phase1-Accounting-Evaluation-2026-12.plan.md) with `o200k_base` for evidence and retries. Compact and minimal [MCP catalogs](plans/CGK-Plan-Era7-Phase2-MCP-Catalog-Optimization-2026-12.plan.md) and [symbol pages](plans/CGK-Plan-Era7-Phase3-Compact-Rendering-Profiles-2026-12.plan.md) preserve existing defaults. |
| 2 · Evidence reuse | v6.4–v6.6 | [Receipts](plans/CGK-Plan-Era7-Phase4-Evidence-Receipts-and-Manifests-2026-12.plan.md) detect overlapping lines at matching revisions. [Delta delivery](plans/CGK-Plan-Era7-Phase5-Delta-Delivery-and-Recovery-2026-12.plan.md) recovers exact text on a miss. [Incremental indexing](plans/CGK-Plan-Era7-Phase6-Incremental-Indexing-2026-12.plan.md) invalidates changed files and their dependents. |
| 3 · Coordinated retrieval | v6.7–v6.9 | [Agent handoffs](plans/CGK-Plan-Era7-Phase7-Multi-Agent-Coordination-2026-12.plan.md) respect edit leases. The [planner](plans/CGK-Plan-Era7-Phase8-Adaptive-Retrieval-Planner-2026-12.plan.md) uses task outcomes to [assemble context](plans/CGK-Plan-Era7-Phase9-Task-Aware-Assembly-2026-12.plan.md) within budget for lookup, debugging, impact analysis and edits. |
| 4 · Integration | v7.0 | The [unified engine](plans/CGK-Plan-Era7-Phase10-Unified-Context-Engine-2026-12.plan.md) combines accounting, evidence identity, delta delivery, incremental indexing and coordinated retrieval. |

**Pending npm releases** — `contextplane@6.0.0` and `contextplane@7.0.0`.

## Era 8 — Production Context Engine (v7.1 → v8.0)

### Milestone 1 — Measurement & Discovery (v7.1–v7.3)

- [x] **Phase 1 (v7.1) — Calibrated Token Accounting:** Wire exact `o200k_base` reference counting and calibrated fast estimates into live telemetry (≤ 5% held-out error).
- [x] **Phase 2 (v7.2) — MCP Schema Compression:** Cap full `tools/list` at 780 `o200k_base` tokens and verify compact parity for shared tools and parameters.
- [x] **Phase 3 (v7.3) — End-to-End Task Evals:** Measure end-to-end context cost per successful task (discovery, arguments, responses, recovery).

### Milestone 2 — Production Integration (v7.4–v7.7)

- [x] **Phase 4 (v7.4) — Live Engine Wiring:** Wire `UnifiedContextEngine` into live MCP tool handlers (shadow → opt-in → default).
- [x] **Phase 5 (v7.5) — Progressive Symbol Delivery:** Cut symbol context cost by 30% via progressive disclosure and compact rendering profiles.
- [x] **Phase 6 (v7.6) — Persistent Continuity:** Persist SQLite receipt metadata with bounded retention for cross-turn delta delivery (-40% repeated evidence).
- [x] **Phase 7 (v7.7) — Budget-Aware Tooling:** Enforce per-call and per-session token budgets across multi-step tool calls (-20% tool calls).

### Milestone 3 — Adaptation & v8.0 Default (v7.8–v8.0)

- [x] **Phase 8 (v7.8) — Outcome-Driven Planning:** Deterministic policy selection with evaluated promotion.
- [x] **Phase 9 (v7.9) — Swarm Coordination:** Reduce multi-agent duplication (-30%) via persistent working-set receipts and lease-aware handoffs.
- [x] **Phase 10 (v8.0) — Default Context Engine:** Benchmark-gated transition of `UnifiedContextEngine` to default (-35% end-to-end tokens per successful task, zero regression).

## Era 9 — Federated Workspace Intelligence (v8.1 → v9.0)

### Milestone 1 — Measurement, Stability & Warm Continuity (v8.1–v8.3)
- [x] **Phase 1 (v8.1) — Session Evaluation & Ratchet:** Expand task evals to >= 40 realistic scenarios (cold, warm, reopened, edit, multi-agent) with multi-turn ratchet gates.
- [ ] **Phase 2 (v8.2) — Cache-Stable Discovery:** Compress and stabilize discovery prefixes (full <= 700 tokens, compact <= 450 tokens).
- [ ] **Phase 3 (v8.3) — Persistent Live Continuity:** Wire persistent SQLite receipts into warm/reopened live MCP sessions.

### Milestone 2 — Incremental Workspace & Bounded Precision (v8.4–v8.7)
- [ ] **Phase 4 (v8.4) — Incremental Workspace Indexing:** Warm-start dirty-journal indexing and selective dependency invalidation.
- [ ] **Phase 5 (v8.5) — Bounded Hybrid Retrieval:** Indexed semantic candidate generation, bounded RRF windows, >= 60% lower hybrid p95 latency, >= 15% nDCG@5.
- [ ] **Phase 6 (v8.6) — Structural Evidence Compression:** Compress repeated paths, diagnostics, and stack traces with recoverable references (>= 35% fewer response tokens).
- [ ] **Phase 7 (v8.7) — Adaptive Multi-Step Navigation:** Strategy selection using intent, confidence, and remaining budget (>= 30% fewer MCP round trips).

### Milestone 3 — Federated Workspace Intelligence (v8.8–v9.0)
- [ ] **Phase 8 (v8.8) — Scoped Repository Federation:** Explicit root manifests, repo-qualified evidence IDs, and optional SCIP enrichment.
- [ ] **Phase 9 (v8.9) — Coordinated Agent Working Sets:** Shared validated evidence metadata, lease-aware handoffs, >= 40% lower duplicate retrieval tokens across 3 agents.
- [ ] **Phase 10 (v9.0) — Adaptive Workspace Engine Default:** Benchmark-gated default rollout (-45% weighted session token cost, -50% warm navigation p95, zero regression).

## Workflow & Prompt-Cache Principles

- **Deterministic Outputs:** Keep `AGENTS.md`, tool schemas (under `900` `o200k_base` tokens), and `repo_map` output strictly deterministic (no volatile timestamps) to maximize LLM prompt-cache hit rates.
- **Compact Plain-Text Tool Formats:** Return terse line-oriented output (`file:L5 | snippet`) rather than indented JSON.
- **Model Tiering & Milestone Compaction:** Isolate noisy audits/reviews in lighter-model subagents and use `ticket.mjs handoff` + `/compact` between milestones.
