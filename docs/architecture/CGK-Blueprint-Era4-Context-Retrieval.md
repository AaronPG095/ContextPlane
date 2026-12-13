---
title: "ContextPlane Era 4 — Faster navigation with verifiable evidence"
status: active
version: "4.0"
plannerModel: gpt-6.3-astra
created: 2026-12-13
---

# ContextPlane Era 4 — Faster navigation with verifiable evidence

**Status: Active, Milestone 1 only.** Aaron approved the Era 4 roadmap and directed the work to loop through Milestone 1. The active scope is phases 1–3 (`v3.1`–`v3.3`). Phases 4–10 remain later candidates outside the active queue and require separate approval before execution.

This plan is based on [v3.0.0 at 62d414f](https://github.com/AaronPG095/ContextPlane/commit/62d414fa9ab9b55eeabf5913f71a5fa9d8246045). The approved active queue is recorded in the [roadmap](../ROADMAP.md). No release date, new dependency or change to a sibling repository is authorized by this document.

## Goal & Non-Goals

A developer asking “where is this symbol used?” should get the correct declaration and enough evidence to act, within a predictable wait and response size. A second request after an edit must reflect the refreshed source. Optimize the time and tokens needed to reach that result, including follow-up reads.

**First investment** — Build a repeatable navigation benchmark. A faster wrong answer fails. A smaller answer that forces more calls may cost more overall. Track both outcomes on the same tasks.

Keep local operation, existing stdio and HTTP clients, and explicit repository boundaries. Defer a hosted index, a required embedding model, automatic edits, and any attempt to infer actual model context occupancy from tool output.

### What the current data says

Local read-only observations on 2026-12-13. The 30-day window includes earlier builds. The first stats report covered 91 tool calls, including 23 legacy measurements. Its estimated 91% savings mixes different baselines and cannot establish retrieval quality. A later SQLite sample included three additional map calls during investigation.

| Recorded operation | Calls | Median | p95 | Maximum |
|---|---:|---:|---:|---:|
| Symbol search via `repo_map(query)` | 24 | 483 ms | 3,191 ms | 20,126 ms |
| Map overview via `repo_map` | 6 | 648 ms | 1,716 ms | 1,716 ms |

Reproduce from the workspace database using the last 30 days of `tool_events`, filtering `tool = 'repo_map'`. Group by whether `target` starts with `query:`, then sort `duration_ms` and take nearest-rank percentiles. Keep only aggregates. With six samples p95 equals the maximum. These observations prioritize investigation. They do not establish a performance target or explain the slowest call.

[server.ts](../../src/server.ts) times index readiness and retrieval together. [workspace-index.ts](../../src/ast/workspace-index.ts) already shares concurrent indexing, applies a refresh interval and supports a watcher. [repo-map.ts](../../src/tools/repo-map.ts) sends queries to symbol search, while overviews rank a graph before filtering by path and depth. Optimizing PageRank alone would miss the slowest recorded request class.

## Architecture & Boundaries

```mermaid
flowchart TD
    C[CLI or MCP request] --> W[WorkspaceSession and index readiness]
    W --> Q{Query supplied?}
    Q -->|Yes| S[Scoped symbol search]
    Q -->|No| G[Graph overview and focus ranking]
    S --> E[Evidence selection]
    G --> E
    E --> R[Bounded response and follow-up handles]
    W -. timings .-> T[Local aggregate telemetry]
    E -. counts .-> T
    R -. measured output .-> L[Session ledger]
    L --> B[Opt-in budget and loopback feed]
    T --> H[Offline benchmark report]
```

Solid lines describe the proposed request and accounting flow. Instrumentation stays outside rendered responses. Benchmark reports compare runs offline. No network service sits on the navigation path.

| Owner | Responsibility | Boundary |
|---|---|---|
| [Workspace session](../../src/workspace-session.ts) and [index](../../src/ast/workspace-index.ts) | Resolve roots, readiness, refresh and consistent reads | Reuse the current watcher and fallback. Never reuse data across unapproved roots. |
| [Symbol store](../../src/store/symbols.ts), [semantic search](../../src/store/semantic.ts) and [PageRank](../../src/ast/pagerank.ts) | Produce candidates with source location, rank and provenance | Preserve the current search path as the control. Optional signals must be removable. |
| [Response budget](../../src/tools/response-budget.ts) and [symbol reader](../../src/tools/read-symbol.ts) | Choose complete rows or spans, count omissions and support exact follow-up | Keep the 12,000-character safety limit. Enforce an optional lower budget before rendering. |
| [Telemetry](../../src/store/telemetry.ts), [ledger](../../src/store/ledger.ts) and [budget reader](../../src/store/budget.ts) | Account for work and show advisory usage | Session output estimates, benchmark token counts and observed provider usage remain distinct. |
| [Ledger feed](../../src/ledger-feed.ts) | Publish the existing local snapshot and event contract | Consumers opt in. Their absence cannot block a request. |

### Design references and choices

- Use [OpenTelemetry spans](https://opentelemetry.io/docs/concepts/signals/traces/) as a model for measuring nested operations. Start with a local monotonic timer and benchmark-only records. Avoid double-counting child time.
- Use [SQLite FTS5 ranking](https://www.sqlite.org/fts5.html#the_bm25_function) as a lexical control. Compare the existing hybrid search and any graph signal on identical candidates before changing defaults.
- Evaluate the existing [SCIP import](../../README.md#compiler-backed-indexing) against fixtures for unresolved-reference gaps. Extend it only when a measured gap remains; keep Tree-sitter available when external indexes are missing, ambiguous or stale.

## Contracts & Invariants

1. **Freshness.** Compare results after an acknowledged refresh with a clean rebuild of the same workspace. Cover edits, renames, deletes, branch changes, watcher failure and rolled-back batches. Retain the documented on-demand refresh window. Never relax hash checks on writes.
2. **Determinism.** Identical snapshot, request and configuration produce identical bytes. Resolve ties by stable relative location and symbol identity. Exclude durations, timestamps and session history from default ranking.
3. **Compatibility.** Keep all eight MCP tools and the serialized `tools/list` below 900 `o200k_base` tokens. Preserve current CLI output, ledger v1 and the loopback JSON/SSE contract. Test both transports and read-only sessions.
4. **Privacy.** Benchmark synthetic or approved fixtures. Add no raw query, absolute path, source text, or credentials to exported measurements. Respect the configured workspace list. No implicit router or cloud call.
5. **Failure behavior.** Bypass an unavailable optional index, discard incompatible derived state and return to the baseline. If freshness cannot be established, surface uncertainty. Do not silently substitute evidence from another root or revision.

### First experiment — v3.1

Add a separate navigation profiling command and report alongside the existing token benchmarks so older results remain interpretable.

| Dimension | Cases |
|---|---|
| Workload | Exact symbol, ambiguous name, no hit, full overview, scoped overview |
| Index state | Fresh database, reopened database, warm process, first request after a controlled edit |
| Refresh mode | On-demand, watcher ready, watcher unavailable |
| Scale | Fixed small and large synthetic fixtures with recorded file and symbol counts |
| Platforms | Same Node version on Windows and Linux, results reported separately |

Run a small deterministic correctness set on each PR. For profiling, start with 30 measured repetitions per selected case after five warm-ups for warm cases only. Reset state explicitly for cold cases. Publish sample counts and raw aggregate timings. Repeat noisy comparisons before drawing conclusions.

Record total wall time plus readiness, Git access when used, lookup or graph construction, ranking, and rendering. Include fixture revision, runtime, refresh mode, result count, output digest, expected targets found, follow-up count and serialized token count. Distinguish skipped stages from zero-duration stages. Record failures alongside successful observations.

**Gate for v3.1** — A repeat run yields the same target set and output digest for unchanged fixtures. An edit changes the expected answer after refresh. A forced watcher failure still returns the baseline evidence. Every measured case reports p50, p95 and count. Timing is informational until repeat runs establish variance.

**Decision for v3.2** — If readiness dominates, measure changed-file detection and refresh cost. If search dominates, inspect the query plan and candidate count. If overview dominates, isolate Git and graph cost before caching either. If no stage consistently dominates, collect more samples and defer the optimization. Set the improvement threshold from the measured noise before testing the candidate.

## PR Slice Breakdown

Each row describes a proposed outcome for a separately approved plan. A version can be split into smaller PRs if its tests or compatibility work warrant it.

### Milestone 1 — Navigation performance

| Phase | Change | Evidence required to proceed |
|---|---|---|
| 1 · v3.1 | Establish the benchmark and stage timings above. | Repeatable report, stable targets and post-edit correctness. |
| 2 · v3.2 | Optimize the largest reproducible source of delay in one path. | Paired before/after runs exceed the predeclared noise threshold. No correctness or output-size regression. |
| 3 · v3.3 | Add derived-result reuse only for repeat work that survives phase 2. Scope keys to workspace, revision, request, configuration and relevant Git state. | Warm requests improve and mutation tests match clean rebuilds. Skip caching if invalidation costs erase the gain. |

### Milestone 2 — Evidence quality

| Phase | Change | Evidence required to proceed |
|---|---|---|
| 4 · v3.4 | Add versioned search tasks with expected declarations, required evidence and deliberate negative cases. Separate tuning and held-out fixtures. | Report recall at five, reciprocal rank, false positives, total tokens and calls per completed task. Keep failures visible per language. |
| 5 · v3.5 | Compare lexical, current hybrid and optional graph-assisted search. | Promote a variant only if held-out quality improves without losing exact matches or exceeding the declared latency and token budgets. |
| 6 · v3.6 | Evaluate gaps in the existing SCIP import (`index --scip`) where fixtures show unresolved references; extend it only if a measured gap remains. | Resolve a previously missed reference and reject stale, conflicting and out-of-scope records. Make no duplicate import path if the existing implementation covers the gap. |
| 7 · v3.7 | Assemble a bounded evidence set from selected declarations, callers and tests. Reserve space for omitted-item notices. | Required evidence remains reachable under tight budgets. Compare total tokens including follow-ups against ordinary navigation. |

### Milestone 3 — Session delivery

| Phase | Change | Evidence required to proceed |
|---|---|---|
| 8 · v3.8 | Offer opt-in session deduplication using content hashes and recoverable handles. | Unchanged evidence can be fetched exactly. Edits invalidate handles, expired sessions recover and separate sessions never suppress one another's results. |
| 9 · v3.9 | Publish replay fixtures for TokenHUD, ADW and router consumers using local contracts. | A fixture client handles reconnection, unavailable peers and schema changes. No sibling repository changes or background service requirements. |
| 10 · v4.0 | Compare fixed retrieval policies by task and budget in offline replay before enabling optional selection. | Promote only policies meeting held-out correctness, latency and token criteria. Provide a deterministic fallback and disable switch. Revisit the major version if no breaking change is justified. |

**Dependencies** — Phase 4 can begin after phase 1. Phase 5 needs phase 4. Phase 6 is an optional experiment and cannot block phase 7. Phase 8 needs reliable invalidation and exact recovery. Phase 10 needs held-out tasks and measured end-to-end costs. Do not postpone a useful release to meet a speculative version number.

## Living Updates & ADRs

| Decision | Current recommendation | Revisit when |
|---|---|---|
| Benchmark enforcement | Enforce exact results immediately. Observe latency first. | Repeated measurements establish platform-specific variance. |
| Cache ownership | Keep derived state disposable and scoped to the existing workspace. | Profiling shows substantial repeated work after the first optimization. |
| Optional integrations | Use local fixtures and existing contracts first. | A named consumer needs a versioned extension and its owner approves it. |

For each approved slice, link the child plan, baseline artifact, independent review and merged PR here. Record architecture decisions for durable schema changes, new dependencies or default ranking changes. Revert an unsuccessful experiment independently and keep the baseline available.

**Planning record** — On 2026-12-13 Aaron approved: “Approved. Update the roadmap and then Loop through milestone one”. This activates Milestone 1 (`v3.1`–`v3.3`) in the roadmap. The blueprint defines ten phases overall; Milestones 2 and 3 remain outside the active queue pending separate approval.
