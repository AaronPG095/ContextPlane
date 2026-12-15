# Roadmap — ContextPlane

Prioritized token-efficiency improvements beyond **v0.1.1**.

---

## Implemented (`v0.2.0` – `v0.9.0`)

- [x] **v0.2.0:** Delta-only re-runs (`run_compact` `delta`), batched `read_symbol` (`symbols[]`), `inbound_refs`-ranked `repo_map` (`limit`), Python & Markdown indexing.
- [x] **v0.3.0 / v0.3.1:** 1-hop dependency context (`include_deps`), `symbols_fts` search (`repo_map(query)`), `tsc` / `eslint` / `biome` / `pytest` compressors, JSON array folding.
- [x] **v0.4.0 / v0.4.1:** 100% local SQLite `tool_events` telemetry across all 6 tools, `stats [--all] [--days <n>] [--json] [--prune]` CLI, and `CGK_CACHE_DIR` test isolation.
- [x] **v0.5.0:** Workspace-attributed `run_compact` & `fetch_chunk` telemetry, `EBUSY`-safe `stats --prune`, zero-bloat short-output pass-through in `generic`, quote- & chain-aware `selectRule()`, `fetch_chunk` `max_lines` safety cap (`120`), and multi-file `git diff` inline budget (`80` lines).
- [x] **v0.6.0:** First-response exact-evidence retrieval (`run_compact` `query`), Windows/Codex `selectRule()` & `compressGit()` matching (`npm.cmd test`, `node .../tsc`, `git --no-pager` / `-C` / `-c`), and zero-inflation guard on clean short `exitCode === 0` outputs.
- [x] **v0.7.0:** Dedicated `node --test` (TAP) and `go test`/`go vet`/`go build` rules, `git diff` `2,400`-char inline budget + `200`-char line cap, and GitHub Actions timestamp-prefix stripping in `generic`.
- [x] **v0.8.0:** Git recency and inbound-reference ranking for truncated `repo_map` results, Go and Rust WASM indexing, lightweight PowerShell and XAML outlines, and docstring search via `repo_map(query)`.
- [x] **v0.9.0:** Dedicated search compression, an 8,000-character non-inflation guard, bounded symbol outlines and line ranges, and `stats --suggestions`.

---

## Remaining Milestones

### Milestone 1 (`v0.7.x` / `v0.9.0`) — Codex Blueprint Slice 3 Re-Measurement
- [x] **Codex Blueprint Slice 3 re-measurement:** Re-ran `v0.9.0` live MCP stdio vs. raw shell across summary-sufficient and `run_compact(..., query)` exact-evidence tasks (92.6%–99.8% token reduction, 0 recovery round-trips; nested Codex CLI trials blocked by sandbox).

### Milestone 3 (`v0.9.0` / `v1.0.0`) — Selective Hooks, Self-Auditing Stats & npm Release
- [x] **Selective opt-in `PreToolUse` hook:** Auto-route *only* proven summary-sufficient commands (`dotnet`, `vitest`, `tsc`, `pytest`), respecting Slice 1's no-go on blind interception (`contextplane hook pre-tool-use`).
- [x] **CI benchmark check:** Guard against token regressions over MCP stdio and verify that the npm tarball works after installation on Linux and Windows.
- [x] **Recursive Improve Phase** ([blueprint](architecture/CGK-Blueprint-Recursive-Improve-Phase-2026-12.md))
  - [x] PR 1 unified hook routing and compressor selection, and preserved CLI arguments.
  - [x] PR 2 bounded repository maps and exact symbol reads.
  - [x] PR 3 recorded net context cost and counted the raw-output baseline once across recovery calls.
  - [x] PR 4 added the installed-tarball and MCP stdio release gates.
- [x] **Rename to ContextPlane (`contextplane`):** Renamed package, CLI (`contextplane` / `ctxplane`), MCP server, hooks, and docs with backward-compatible `CGK_*` env fallbacks.
- [x] **Public `v1.0.0` npm release:** Published `contextplane` for zero-clone `npx -y contextplane` usage.

### Phase 2 — Follow-up Improvements

- [x] PR 1 fixed the Node 22.5.0 CI matrix and added the Cargo compressor.
- [x] PR 2 expanded CI benchmark coverage to nine of ten compressors.
- [x] PR 3 added worktree-aware stats and the `--rule` and `--limit` filters.
- [x] PR 4 expanded the PreToolUse hook, added `CGK_HOOK_ALLOWLIST`, and added the `hook test` dry run.

### Phase 3 — Consistent Indexing and Exact Artifact Evidence

- [x] PR 1 made AST snapshot refreshes atomic and rejects stale symbol cursors.
- [x] PR 2 resolves TypeScript references to their declarations.
- [x] PR 3 bounds memory during command capture and commits artifacts after ingestion.
- [x] PR 4 budgets and paginates exact artifact evidence across MCP and CLI.

---

## Next-Era Roadmap (`v1.1` → `v2.0`) — Universal Context Plane

See architecture blueprint: [Next-Era Architecture](architecture/CGK-Blueprint-Next-Era-Architecture-v1.1-to-v2.0.md).

- [x] **Phase 1 (`v1.1`) — MCP 2026 Protocol Modernization & UX Polish:** Add `ToolAnnotations` (`readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`), `notifications/progress` for long runs/indexing, and `artifact://` MCP Resources while keeping `tools/list` `<900` tokens.
- [x] **Phase 2 (`v1.2`) — Event-Driven File Watching & Shared Local Daemon:** Add opt-in debounced `fs.watch` incremental AST updates (`<50ms`) and an optional shared local IPC daemon for multi-agent/swarm concurrency.
- [x] **Phase 3 (`v1.3`) — Personalized PageRank `repo_map` & Task-Focused Ranking:** Upgrade `repo_map` to Personalized PageRank over the file/symbol graph seeded by git changes or `focus_files[]`.
- [x] **Phase 4 (`v1.4`) — Multi-Language Declaration Resolution:** Generalize `typescript-bindings.ts` into a pluggable `BindingResolver` for Python, Go, Rust, and C#.
- [x] **Phase 5 (`v1.5`) — SQLite Call Graph & Blast-Radius Impact Analysis:** Add `symbol_calls` edges and recursive-CTE 2-hop impact + targeted-test mapping.
- [x] **Phase 6 (`v1.6`) — Declarative Extensible Compressor Rules & JSON Folding:** Support `.contextplane/rules.json`, built-in JSON/NDJSON structural folding, and `rule test` CLI.
- [x] **Phase 7 (`v1.7`) — Optional MCP-to-MCP Compression Gateway:** Add `contextplane proxy` to spill oversized upstream MCP payloads into FTS5 + optional `--shrink-schemas`.
- [x] **Phase 8 (`v1.8`) — Hash-Verified AST Symbol Editing (`edit_symbol`):** Add hash-verified symbol replacement primitive with immediate single-file re-indexing.
- [x] **Phase 9 (`v1.9`) — Optional Compiler-Grade Enrichment (SCIP & Passive LSP):** Add `index --scip` import and opt-in passive `--lsp` fallback for dynamic/ambiguous targets.
- [x] **Phase 10 (`v2.0`) — Opt-In Hybrid Semantic Retrieval & Session Context Ledger:** Add optional local symbol embeddings + FTS5 BM25 RRF fusion and `TokenHUD`-ready session ledgers.

---

## Era 3 — Federated, Network-Capable & Temporally-Aware Context Plane (`v2.1` → `v3.0`)

- [x] **Phase 0 (`v2.1`) — Post-`v2.0` Architectural Deepening & Release Hygiene:** Consolidate `LanguageIndexAdapter` (Go first), `Snapshot Commit` seam, `WorkspaceSession` seam, unified `TelemetryQuery`, and shared measured `run`/`fetch`; update `docs/ARCHITECTURE.md` to `v2.0`, fix `package.json` `bin` paths, and configure Windows-safe Vitest concurrency.
- [x] **Phase 1 (`v2.2`) — Streamable HTTP MCP Transport & Remote Daemon:** Add `contextplane serve --http --port <p> [--token <t>]` single-endpoint `/mcp` Streamable HTTP transport with on-demand SSE streaming and Bearer auth over `WorkspaceSession`.
- [x] **Phase 2 (`v2.3`) — Cross-Repo Workspace Federation & Polyrepo Blast Radius:** Support `.contextplane/workspace.json` to federate sibling repo DBs, resolve cross-repo package/contract edges, and extend `impact` across federated repos.
- [x] **Phase 3 (`v2.4`) — Temporal Git & Architectural Memory Layer:** Incrementally index git churn, co-change coupling, and links to `CONTEXT.md` / `docs/adr/` / `docs/lessons.md`, surfacing compact risk/ADR tags in `repo_map` and `read_symbol`.
- [x] **Phase 4 (`v2.5`) — Transactional Multi-Symbol Refactoring & Edit-Verify Loop:** Implemented the hash-verified `edit_symbols` MCP tool and `edit-symbols` CLI, with optional verification and rollback on failure.
- [x] **Phase 5 (`v3.0`) — Live Context Budget Controller & TokenHUD Bridge:** Added opt-in session token budgets, 80%/100% advisory thresholds, an `AGENTS.md` prompt-input fingerprint stability signal, and a loopback JSON/SSE producer feed while preserving one-shot ledger output.

---

## Active Milestone

### Milestone 1 — Navigation performance (`v3.1`–`v3.3`)

See [Era 4 Context Retrieval blueprint](architecture/CGK-Blueprint-Era4-Context-Retrieval.md). Aaron approved: “Approved. Update the roadmap and then Loop through milestone one”.

#### Phase 1: v3.1 — Establish navigation benchmark
- [x] Era 4 blueprint and roadmap approved — `docs/plans/CGK-Plan-Era4-Roadmap-2026-12.plan.md`
- [x] Establish repeatable navigation benchmark and stage timings; confirm stable targets, post-edit correctness and baseline measurements. Plan: `docs/plans/CGK-Plan-Era4-Navigation-Benchmark-2026-12.plan.md`. See [blueprint](architecture/CGK-Blueprint-Era4-Context-Retrieval.md#first-experiment--v31).

#### Phase 2: v3.2 — Optimize measured bottleneck
- [x] Optimize the largest reproducible source of delay in one path, only when paired before/after runs exceed the measured noise threshold without correctness or output-size regression. Plan: `docs/plans/CGK-Plan-Era4-Navigation-Optimization-2026-12.plan.md`. See [blueprint](architecture/CGK-Blueprint-Era4-Context-Retrieval.md#pr-slice-breakdown).

#### Phase 3: v3.3 — Add justified derived-result reuse
- [x] Add derived-result reuse only for repeat work that remains after phase 2; scope keys to workspace, revision, request, configuration and relevant Git state. Skip caching if invalidation costs erase the gain. Plan: `docs/plans/CGK-Plan-Era4-Reuse-Decision-2026-12.plan.md`. See [blueprint](architecture/CGK-Blueprint-Era4-Context-Retrieval.md#pr-slice-breakdown).
- [ ] Era7 Phase4 Evidence Receipts and Manifests *(in progress)* — `docs/plans/CGK-Plan-Era7-Phase4-Evidence-Receipts-and-Manifests-2026-12.plan.md`
- [ ] Era7 Phase5 Delta Delivery and Recovery *(in progress)* — `docs/plans/CGK-Plan-Era7-Phase5-Delta-Delivery-and-Recovery-2026-12.plan.md`
- [ ] Era7 Phase6 Incremental Indexing *(in progress)* — `docs/plans/CGK-Plan-Era7-Phase6-Incremental-Indexing-2026-12.plan.md`
- [ ] Era7 Phase7 Multi Agent Coordination *(in progress)* — `docs/plans/CGK-Plan-Era7-Phase7-Multi-Agent-Coordination-2026-12.plan.md`
- [ ] Era7 Phase8 Adaptive Retrieval Planner *(in progress)* — `docs/plans/CGK-Plan-Era7-Phase8-Adaptive-Retrieval-Planner-2026-12.plan.md`
- [ ] Era7 Phase9 Task Aware Assembly *(in progress)* — `docs/plans/CGK-Plan-Era7-Phase9-Task-Aware-Assembly-2026-12.plan.md`
- [ ] Era7 Phase10 Unified Context Engine *(in progress)* — `docs/plans/CGK-Plan-Era7-Phase10-Unified-Context-Engine-2026-12.plan.md`
- [x] Native Navigation Batch Pipeline — `docs/plans/CGK-Plan-Native-Navigation-Batch-Pipeline-2026-12.plan.md`

---

## Later Era 4 Milestones (outside the active queue)

The Era 4 blueprint contains ten phases in total. Only phases 1–3 are active under Milestone 1; these later phases remain candidates and require their own approval before entering the active queue.

### Milestone 2 — Evidence quality (`v3.4`–`v3.7`)
- [x] **Phase 4 (`v3.4`):** Add versioned search tasks with expected declarations, required evidence and deliberate negative cases; separate tuning and held-out fixtures.
- [x] **Phase 5 (`v3.5`):** Compare lexical, current hybrid and optional graph-assisted search on held-out tasks.
- [x] **Phase 6 (`v3.6`):** Evaluate gaps in the existing SCIP import (`index --scip`) against fixtures; extend it only if a measured unresolved-reference gap remains.
- [x] **Phase 7 (`v3.7`):** Assemble a bounded evidence set from selected declarations, callers and tests.

### Milestone 3 — Session delivery (`v3.8`–`v4.0`)
- [x] **Phase 8 (`v3.8`):** Offer opt-in session deduplication using content hashes and recoverable handles.
- [x] **Phase 9 (`v3.9`):** Publish replay fixtures for TokenHUD, ADW and router consumers using local contracts.
- [x] **Phase 10 (`v4.0`):** Compare fixed retrieval policies by task and budget in offline replay before enabling optional selection.

See the [Era 4 Context Retrieval blueprint](architecture/CGK-Blueprint-Era4-Context-Retrieval.md) for phase gates, evidence requirements and dependencies.

---

## Era 5 — Context Rot Prevention, Progressive Disclosure & Demand-Driven Fabric (`v4.1` → `v5.0`)

### Milestone 1 — Immediate Leverage (Wiring & Hardening, `v4.1`–`v4.3`)
- [x] **Phase 1 (`v4.1`):** Wire `assembleEvidenceSet`, `SessionDedupCache`, and `selectRetrievalPolicy` live into MCP (`server.ts`) & CLI (`cli.ts`), keeping `tools/list` `<900` tokens.
- [x] **Phase 2 (`v4.2`):** Production-harden Streamable HTTP daemon (idle session expiry) and publish `contextplane@4.2.0` to npm.
- [x] **Phase 3 (`v4.3`):** Consolidate `LanguageIndexAdapter` across TS/JS, Python, Rust, and C# to shrink `src/ast/extract.ts`.

### Milestone 2 — Context Rot Prevention & Progressive Disclosure (`v4.4`–`v4.6`)
- [x] **Phase 4 (`v4.4`):** **Context Rot Auditor (`contextplane rot`):** Inspect session ledgers/transcripts for repeated-read waste, bloat spikes, and soft context-rot warnings.
- [x] **Phase 5 (`v4.5`):** **Progressive Disclosure Working-Set (`contextplane state`):** Auto-maintain a compact, hash-addressed session state summary for lossless `/compact` resets.
- [x] **Phase 6 (`v4.6`):** **MCP Proxy Verb-Dispatch (`contextplane proxy --collapse`):** Collapse multi-tool upstream MCP servers into domain routers + on-demand schema help.

### Milestone 3 — Demand-Driven Query Engine & Swarm Context Fabric (`v4.7`–`v5.0`)
- [x] **Phase 7 (`v4.7`):** **Demand-Driven Query Memoization:** Dependency-tracked invalidation for `repo_map`, `impact`, and `evidence`.
- [x] **Phase 8 (`v4.8`):** **Cross-Agent Shared Working-Set Bus:** Share `SessionDedupCache` handles and symbol edit leases across swarm agents on the HTTP/IPC daemon.
- [x] **Phase 9 (`v5.0`):** **Unified `v5.0` Eval Gate & npm Release:** Combined navigation, recall, context-rot, and proxy-compression CI gate + `contextplane@5.0.0` npm publish.

---

## Era 6 — Adaptive Context Plane, Evaluation Ratchets & Multi-Agent Autonomy (`v5.1` → `v6.0`)

### Milestone 1 — Immediate Leverage (`v5.1`–`v5.3`)
- [x] **Phase 1 (`v5.1`):** **Evaluation ratchet & baseline gate:** Capture `v5.0` baselines, CI regression enforcement, and docs reconciliation.
- [x] **Phase 2 (`v5.2`):** **Unified policy execution:** Apply `selectRetrievalPolicy` consistently across live lexical/hybrid/graph paths.
- [x] **Phase 3 (`v5.3`):** **Evidence continuity:** Agent-scoped delivery receipts, revision-aware handles, and explicit recovery.

### Milestone 2 — Reliability & Parity (`v5.4`–`v5.6`)
- [x] **Phase 4 (`v5.4`):** **Agent task evaluation harness:** Realistic lookup, debugging, impact-analysis, and edit tasks with token cost & recovery metrics.
- [x] **Phase 5 (`v5.5`):** **Cross-client conformance:** Shared CLI, stdio, and HTTP scenarios, plus supported-client smoke tests.
- [x] **Phase 6 (`v5.6`):** **Core modularization:** Separate retrieval, indexing, rendering, and transport responsibilities. [Plan](plans/CGK-Plan-Era6-Phase6-Core-Modularization-2026-12.plan.md).

### Milestone 3 — Scale & Autonomy (`v5.7`–`v6.0`)
- [x] **Phase 7 (`v5.7`):** **Multi-agent coordination:** Integrate edit leases, ownership, expiry, and worktree isolation. [Plan](plans/CGK-Plan-Era6-Phase7-Multi-Agent-Coordination-2026-12.plan.md)
- [x] **Phase 8 (`v5.8`):** **Adaptive retrieval routing:** Shadow-mode policy selection informed by local task outcomes. [Plan](plans/CGK-Plan-Era6-Phase8-Adaptive-Retrieval-Routing-2026-12.plan.md)
- [x] **Phase 9 (`v6.0`):** **Autonomous context optimization:** Bounded policy promotion, local observability, rollback, and stable public contracts. [Plan](plans/CGK-Plan-Era6-Phase9-Autonomous-Context-Optimization-2026-12.plan.md). npm publication of `contextplane@6.0.0` pending.

## Era 7 (`v6.1` → `v7.0`)

### Milestone 1 (`v6.1`–`v6.3`)
- [x] **Phase 1 (`v6.1`): Accounting & Evaluation.** Count task evidence and retries with `o200k_base` and calibrate the estimator offline. [Plan](plans/CGK-Plan-Era7-Phase1-Accounting-Evaluation-2026-12.plan.md).
- [x] **Phase 2 (`v6.2`): MCP Catalog Optimization.** Add compact and minimal tool profiles while preserving the full default. [Plan](plans/CGK-Plan-Era7-Phase2-MCP-Catalog-Optimization-2026-12.plan.md).
- [x] **Phase 3 (`v6.3`) — Compact Rendering Profiles.** Add compact and minimal symbol pages while preserving standard output by default. [Plan](plans/CGK-Plan-Era7-Phase3-Compact-Rendering-Profiles-2026-12.plan.md).

### Milestone 2 (`v6.4`–`v6.6`)
- [x] **Phase 4 (`v6.4`) — Evidence Receipts & Manifests.** Track unique evidence per session and detect overlapping lines at matching revisions. [Plan](plans/CGK-Plan-Era7-Phase4-Evidence-Receipts-and-Manifests-2026-12.plan.md).
- [x] **Phase 5 (`v6.5`) — Delta Delivery & Recovery.** Send changed lines against a verified session receipt and recover exact text on a miss. [Plan](plans/CGK-Plan-Era7-Phase5-Delta-Delivery-and-Recovery-2026-12.plan.md).
- [x] **Phase 6 (`v6.6`) — Incremental Indexing.** Track dirty files and evict cached enrichments for changed files and their transitive dependents. [Plan](plans/CGK-Plan-Era7-Phase6-Incremental-Indexing-2026-12.plan.md).

### Milestone 3 (`v6.7`–`v6.9`)
- [x] **Phase 7 (`v6.7`) — Multi-Agent Coordination:** Tailor working sets to recipients, integrate handoffs with leases, and share context across the swarm without conflicts.
- [x] **Phase 8 (`v6.8`) — Adaptive Retrieval Planner:** Score candidates using task outcomes and plan retrieval within the available token budget.
- [x] **Phase 9 (`v6.9`) — Task-Aware Assembly:** Assemble context packets for lookup, debugging, impact-analysis, and edit tasks within strict token budgets.

### Milestone 4 (`v7.0`)
- [x] **Phase 10 (`v7.0`) — Unified Context Engine:** Combine token accounting, evidence identity, delta delivery, incremental indexing and coordinated retrieval. Gate default adoption on benchmarks. npm publication is pending.

## Workflow & Prompt-Cache Principles

- **Deterministic Outputs:** Keep `AGENTS.md`, tool schemas (under `900` `o200k_base` tokens), and `repo_map` output strictly deterministic (no volatile timestamps) to maximize LLM prompt-cache hit rates.
- **Compact Plain-Text Tool Formats:** Return terse line-oriented output (`file:L5 | snippet`) rather than indented JSON.
- **Model Tiering & Milestone Compaction:** Isolate noisy audits/reviews in lighter-model subagents and use `ticket.mjs handoff` + `/compact` between milestones.
