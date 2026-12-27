# ContextPlane architecture (v10.9)

## Runtime boundaries

- `src/cli.ts` dispatches local commands and starts MCP over stdio or HTTP. `src/server.ts` registers tools by profile and creates sessions over a shared workspace. `src/workspace-session.ts` manages workspace resources.
- `src/engine/context-engine.ts` ranks candidates, assembles token-budgeted task packets, tracks invalidation and coordinates evidence delivery and handoffs per agent.
- `src/ast/` parses source with Tree-sitter, extracts symbols and references, and resolves bindings. Optional SCIP imports and LSP enrichment add navigation facts. `src/store/` persists indexes, command artifacts, receipts and telemetry in SQLite.
- `src/evidence/` identifies source ranges by path, revision and inclusive line bounds. Session receipts distinguish candidates sharing a range. Delta delivery falls back to full evidence when needed.
- `src/compress/` runs commands, captures output and selects compression rules. `src/compaction/` factors repeated structure into recoverable references. Tools such as `run_compact` and `fetch_chunk` expose summaries and stored lines.
- `src/navigation/` selects strategies for batch queries. The adaptive defaults require benchmark evidence of at least 45% lower weighted session token cost, 50% lower warm navigation p95 and zero regressions. Missing or failing metrics select the baseline.
- `src/federation/` validates explicit repository manifests and repo-qualified evidence IDs. Working sets coordinate lease ownership, validated metadata and handoffs across agents.
- `src/proxy/` forwards upstream MCP calls and can collapse tool schemas when discovery returns a complete list. `src/http/server.ts` serves streamable MCP at `/mcp` and closes idle sessions.

## Safety boundaries

- Every HTTP MCP request must pass the Host allowlist check, including authenticated requests. Non-loopback listeners require a bearer token and default to `readOnly`. The CLI requires `--allow-write` to opt into remote writes.
- The CLI rejects unknown tool profiles. Valid values are `full`, `compact`, `minimal` and `batch`. Editing requires a writable session with the full profile.
- `src/hook.ts` rewrites eligible standalone shell commands through `contextplane run` using `updatedInput`. It leaves permission decisions to the host and never emits `permissionDecision: 'allow'`.
- Indexing and scoped reads check resolved paths against the workspace or declared repository root to prevent symlink escapes. Edit targets must be regular files at their canonical paths. `edit_symbol` checks source freshness and the expected span hash. Only AST spans are editable. SCIP-only and shared spans are rejected.
- On POSIX, `killTree` in `src/compress/runner.ts` sends SIGKILL to the command's process group. Windows uses `taskkill /T /F`.

## Persistence and performance

- `openDatabase` sets a 5-second SQLite `busy_timeout` before enabling WAL for file databases. Initialization failures close the connection.
- Cache pruning inspects candidates read-only and requires `CACHE_APPLICATION_ID`. It preserves databases with sidecars, existing roots, protected records or inspection errors.
- Hybrid search lazily builds semantic FTS when a query has concept features and refreshes changed symbol IDs. Repository maps batch temporal churn, coupling and memory-tag queries across results.
- Single-file updates scope rebinding to affected files and callers. Cross-package resolvers can widen the scope to a language. Full snapshots and SCIP imports use unrestricted rebinding.
- Session receipt and snapshot maps retain 256 entries each, evicting the oldest by last recording or update. The persistent receipt store defaults to 4,096 entries.
- In-memory leases expire on lookup. Acquisition and renewal amortize full sweeps to at most once per minute. Federated transactions use an expiry index to remove up to 64 expired lease-only rows while retaining validated metadata.

## Qualification

Node.js 22.13.0 or later is required. `npm run qualify` cleans and rebuilds `dist/`, strictly typechecks source and tests, runs tests, benchmarks and the ratchet gate, then smoke-tests the npm tarball. The smoke check rejects packaged JavaScript, source maps and declarations without corresponding TypeScript sources in Git HEAD.
