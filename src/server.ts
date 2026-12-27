import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { checkedSourcePath } from './ast/indexer.js';
import type { DatabaseSync } from 'node:sqlite';
import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { RequestHandlerExtra } from '@modelcontextprotocol/sdk/shared/protocol.js';
import {
  ErrorCode,
  McpError,
  type ServerNotification,
  type ServerRequest,
  type ToolAnnotations,
} from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import type { UnifiedContextEngine } from './engine/context-engine.js';
import {
  resolveAdaptiveWorkspaceEngineDefaults,
  type AdaptiveWorkspaceBenchmarkMetrics,
  type AdaptiveWorkspaceEngineConfig,
  type AdaptiveWorkspaceEngineResolution,
} from './navigation/adaptive-default.js';
import type { ArtifactStore } from './store/artifacts.js';
import { newSessionId } from './store/ledger.js';
import type { SymbolStore } from './store/symbols.js';
import type { RecordToolEventInput, TelemetryStore } from './store/telemetry.js';
import { editSymbol, editSymbols } from './tools/edit-symbol.js';
import { adaptiveNavigationSchema, batchQuerySchema, runAdaptiveNavigation, runBatchQuery } from './tools/batch-query.js';
import { SessionBudgetTracker } from './tools/response-budget.js';
import { findReferences } from './tools/find-references.js';
import { formatEdit, formatEdits } from './render/formatters.js';
import { readSymbolsWithRefresh } from './tools/read-symbol.js';
import { repoMap } from './tools/repo-map.js';
import { SessionDedupCache } from './store/session-dedup.js';
import { measuredFetchChunk, measuredRunCompact, recordToolEvent } from './tools/measured-artifacts.js';
import { symbolOutline } from './tools/symbol-outline.js';
import { runVerifier } from './tools/verify-command.js';
import { createWorkspaceSessions, type WorkspaceOptions, type WorkspaceSession } from './workspace-session.js';
import { federationLookup, federationLookupSchema, runWorkingSet, workingSetSchema } from './federation/live.js';

export interface GatekeeperServerOptions extends WorkspaceOptions {
  sessionId?: string;
  toolProfile?: 'full' | 'compact' | 'minimal' | 'batch';
  adaptiveBenchmarkMetrics?: AdaptiveWorkspaceBenchmarkMetrics;
  adaptiveOptOut?: boolean;
  compressEvidence?: boolean;
}

export interface GatekeeperServerInstance {
  readonly adaptivePolicy: AdaptiveWorkspaceEngineResolution;
  contextEngine: UnifiedContextEngine | undefined;
  server: McpServer;
  db: DatabaseSync;
  artifactStore: ArtifactStore;
  symbolStore: SymbolStore;
  telemetryStore: TelemetryStore;
  createSession: (readOnly?: boolean) => McpServer;
  close: () => Promise<void>;
}

const readOnlyAnnotations = {
  readOnlyHint: true,
  openWorldHint: false,
} satisfies ToolAnnotations;

const artifactMimeType = 'text/plain';

async function notify(signal: AbortSignal, send: () => Promise<void>): Promise<void> {
  if (signal.aborted) return;
  let onAbort: () => void = () => {};
  const aborted = new Promise<void>((resolve) => {
    onAbort = resolve;
    signal.addEventListener('abort', onAbort, { once: true });
  });
  try {
    await Promise.race([send(), aborted]);
  } catch {
    // Optional notifications must not fail the tool.
  } finally {
    signal.removeEventListener('abort', onAbort);
  }
}

function reportProgress(
  extra: RequestHandlerExtra<ServerRequest, ServerNotification>,
  progress: number,
  message: string,
): Promise<void> | undefined {
  const progressToken = extra._meta?.progressToken;
  if (progressToken === undefined) return;
  return notify(extra.signal, () => extra.sendNotification({
    method: 'notifications/progress',
    params: { progressToken, progress, total: 2, message },
  }));
}

function fileBaseline(root: string, file: string, fallback: string) {
  const baselineText = safeFileText(root, file, fallback);
  return { baselineText, baselineChars: baselineText.length };
}

function safeFileText(rootDir: string, relFile: string, fallback: string): string {
  try {
    return readFileSync(checkedSourcePath(rootDir, relFile), 'utf8');
  } catch {
    return fallback;
  }
}

function readPackageVersion(): string {
  for (const path of ['../../package.json', '../package.json']) {
    try {
      const pkg = JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')) as
        { version?: unknown } | null;
      if (typeof pkg?.version === 'string' && pkg.version) return pkg.version;
    } catch {
      // Try the next package location if this one cannot be read or parsed.
    }
  }
  return '2.2.0';
}

/**
 * Creates the ContextPlane MCP server with low-schema-token tools
 * backed by SQLite FTS5 and incremental Tree-sitter WASM indexing.
 */
export function createGatekeeperServer(
  options: GatekeeperServerOptions = {},
): GatekeeperServerInstance {
  const toolProfile = z.enum(['full', 'compact', 'minimal', 'batch']).default('full')
    .parse(options.toolProfile === undefined ? process.env.CONTEXTPLANE_TOOL_PROFILE : options.toolProfile);
  const adaptivePolicy = resolveAdaptiveWorkspaceEngineDefaults(options.adaptiveBenchmarkMetrics, {
    optOut: options.adaptiveOptOut,
  });
  const semantic = process.env.CONTEXTPLANE_SEMANTIC;
  const { defaultWorkspace, openSession, close } = createWorkspaceSessions({
    ...options,
    hybridSearch: options.hybridSearch ?? (semantic === undefined
      ? adaptivePolicy.config.boundedHybridRetrieval : ['1', 'true'].includes(semantic)),
    incrementalIndexing: adaptivePolicy.config.incrementalIndexing,
  });

  const createSession = (readOnly = false, primary = false): McpServer => {
    const { workspace, attach, release } = openSession();
    const id = primary ? options.sessionId?.trim() || newSessionId() : randomUUID();
    const session = registerSession(workspace, readOnly, id, toolProfile, adaptivePolicy.config, options.compressEvidence);
    const closeSession = attach(session.close.bind(session));
    session.close = primary ? close : closeSession;
    session.server.onclose = () => {
      void (primary ? close() : release()).catch((error) => session.server.onerror?.(error));
    };
    return session;
  };

  return {
    adaptivePolicy,
    contextEngine: defaultWorkspace.contextEngine,
    server: createSession(false, true),
    db: defaultWorkspace.db,
    artifactStore: defaultWorkspace.artifactStore,
    symbolStore: defaultWorkspace.symbolStore,
    telemetryStore: defaultWorkspace.telemetryStore,
    createSession: (readOnly) => createSession(readOnly),
    close,
  };
}

const mcpInput = <T extends z.ZodRawShape>(shape: T) => z.object(shape).meta({ $schema: undefined });

function registerSession({
  listArtifactIds, readArtifact, rememberArtifact, getWorkspace, getArtifactWorkspace, track,
}: WorkspaceSession, readOnly: boolean, sessionId: string,
  profile: GatekeeperServerOptions['toolProfile'],
  adaptive: AdaptiveWorkspaceEngineConfig,
  compressEvidence = false,
): McpServer {
  const minimal = profile === 'minimal';
  const compact = profile === 'compact';
  // Trim only discovery metadata. Zod still validates both bounds on every call.
  const toolInteger = (minimum: number) => z.number().int().min(minimum).meta({
    maximum: undefined, ...(compact && { minimum: undefined }),
  });
  const canEdit = !readOnly && profile === 'full';
  const server = new McpServer({
    name: 'contextplane',
    version: readPackageVersion(),
  });
  // The SDK lists tools in registration order. Keep registration synchronous
  // and independent of workspace data, session identifiers and telemetry.
  const registerTool: McpServer['registerTool'] = (name, config, handler) => {
    const tool = server.registerTool(name, compact ? { ...config, description: undefined } : config, handler);
    // MCP defaults absent task support to forbidden for synchronous tools.
    if (tool.execution?.taskSupport === 'forbidden') delete tool.execution;
    return tool;
  };
  const safeRecord = (telemetry: TelemetryStore, input: RecordToolEventInput): void =>
    recordToolEvent(telemetry, sessionId, input);

  server.registerResource(
    'artifact',
    new ResourceTemplate('artifact://{id}', {
      list: () => {
        return { resources: [...listArtifactIds()].map((id) => ({ uri: `artifact://${id}`, name: id })) };
      },
    }),
    { mimeType: artifactMimeType, description: 'Stored command output.' },
    (uri, { id }) => {
      if (typeof id !== 'string' || uri.href !== `artifact://${id}`) {
        throw new McpError(ErrorCode.InvalidParams, `Invalid artifact URI: ${uri}`);
      }
      const text = readArtifact(id, (store) => store.readSnapshot(() => store.readTextPreview(id)));
      if (text === undefined) {
        throw new McpError(ErrorCode.InvalidParams, `Artifact ${id} not found.`);
      }
      return { contents: [{ uri: uri.href, mimeType: artifactMimeType, text }] };
    },
  );

  if (!readOnly && !minimal) registerTool(
    'run_compact',
    {
      description: 'Summarize command output',
      // Command execution uses MCP's destructive, open-world defaults.
      inputSchema: mcpInput({
        command: z.string(),
        cwd: z.string().optional(),
        timeout_ms: toolInteger(1).optional(),
        delta: z.boolean().optional(),
        query: z.string().optional(),
      }),
    },
    ({ command, cwd, timeout_ms, delta, query }, extra) => track(async () => {
      const ws = getWorkspace(cwd);
      await reportProgress(extra, 1, 'Running command');
      const { result, text } = await measuredRunCompact({ ...ws, sessionId }, {
        command,
        cwd: ws.rootDir,
        timeoutMs: timeout_ms,
        engine: ws.contextEngine,
        sessionId,
        delta,
        query,
        compressEvidence,
        structuralEvidenceCompression: adaptive.structuralEvidenceCompression,
      }, 'mcp');
      rememberArtifact(result.artifact_id, ws.rootDir);
      await notify(extra.signal, () => server.server.sendResourceListChanged());
      await reportProgress(extra, 2, 'Output stored');
      return {
        content: [{ type: 'text', text }],
        ...(result.exit_code !== 0 ? { isError: true } : {}),
      };
    }),
  );

  if (!minimal) registerTool(
    'fetch_chunk',
    {
      description: 'Fetch artifact lines',
      annotations: readOnlyAnnotations,
      inputSchema: mcpInput({
        artifact_id: z.string(),
        query: z.string().optional(),
        line_range: z.string().optional(),
        context_lines: toolInteger(0).optional(),
        max_lines: toolInteger(1).optional(),
        cursor: z.string().optional(),
      }),
    },
    ({ artifact_id, query, line_range, context_lines, max_lines, cursor }) => {
      const ws = getArtifactWorkspace(artifact_id);
      const text = measuredFetchChunk({ ...ws, sessionId }, {
        artifact_id,
        query,
        line_range,
        context_lines,
        max_lines,
        cursor,
      }, 'mcp');
      return {
        content: [{ type: 'text', text }],
      };
    },
  );

  const mapInput = mcpInput({
    path: z.string().optional(),
    depth: toolInteger(0).optional(),
    limit: toolInteger(1).optional(),
    query: z.string().optional(),
    root: z.string().optional(),
    focus_files: z.array(z.string()).optional(),
    dedup: z.boolean().optional(),
  });
  registerTool(
    'repo_map',
    {
      description: 'Rank files/symbols',
      annotations: readOnlyAnnotations,
      inputSchema: profile === 'full' ? mapInput : mcpInput(mapInput.omit({ focus_files: true }).shape),
    },
    ({ path, depth, limit, query, root, focus_files, dedup }: z.infer<typeof mapInput>, extra) => track(async () => {
      const started = Date.now();
      const ws = getWorkspace(root);
      await reportProgress(extra, 1, 'Preparing repository index');
      await ws.index.ensureIndexed();
      const res = repoMap(ws.symbolStore, { path, depth, limit, query, focus_files, rootDir: ws.rootDir });
      const delivered = SessionDedupCache.isEnabled()
        ? ws.workingSetBus.dedupCache.deliver(res.content, dedup === false).content
        : res.content;
      safeRecord(ws.telemetryStore, {
        tool: 'repo_map',
        target: query ? `query:${query}` : (path ?? '.'),
        baselineText: res.content,
        baselineChars: res.content.length,
        returnedText: delivered,
        returnedChars: delivered.length,
        durationMs: Date.now() - started,
      });
      await reportProgress(extra, 2, 'Repository map ready');
      return { content: [{ type: 'text', text: delivered }] };
    }),
  );

  registerTool(
    'symbol_outline',
    {
      annotations: readOnlyAnnotations,
      inputSchema: mcpInput({
        file: z.string(),
        root: z.string().optional(),
        limit: toolInteger(1).optional(),
        query: z.string().optional(),
      }),
    },
    ({ file, root, limit, query }) => track(async () => {
      const started = Date.now();
      const ws = getWorkspace(root);
      await ws.index.ensureIndexed();
      const res = ws.symbolStore.readSnapshot(() => symbolOutline(ws.symbolStore, { file, limit, query }));
      safeRecord(ws.telemetryStore, {
        tool: 'symbol_outline',
        target: res.file,
        ...fileBaseline(ws.rootDir, res.file, res.content),
        returnedText: res.content,
        returnedChars: res.content.length,
        durationMs: Date.now() - started,
      });
      return { content: [{ type: 'text', text: res.content }] };
    }),
  );

  const readInput = mcpInput({
    file: z.string(),
    symbol: z.string().optional(),
    symbols: z.array(z.string()).min(1).optional(),
    include_deps: z.boolean().optional(),
    profile: z.enum(['standard', 'compact', 'minimal']).optional(),
    cursor: z.string().optional(),
    root: z.string().optional(),
  });
  registerTool(
    'read_symbol',
    {
      description: 'Bodies, hashes or signatures',
      annotations: readOnlyAnnotations,
      inputSchema: minimal
        ? mcpInput(readInput.omit({ symbols: true, include_deps: true }).required({ symbol: true }).shape)
        : readInput,
    },
    ({ file, symbol, symbols, include_deps, profile: renderProfile, cursor, root }: z.infer<typeof readInput>) => track(async () => {
      const started = Date.now();
      const targets = symbols?.length ? symbols : symbol ? [symbol] : [];
      if (targets.length === 0) {
        throw new Error('Provide "symbol" or "symbols".');
      }
      const ws = getWorkspace(root);
      await ws.index.ensureIndexed();
      const res = await readSymbolsWithRefresh(ws.symbolStore, {
        rootDir: ws.rootDir,
        file,
        symbols: targets,
        includeDeps: include_deps,
        profile: renderProfile,
        cursor,
      }, (target) => ws.index.refreshFile(target));
      const { text } = res;
      safeRecord(ws.telemetryStore, {
        tool: 'read_symbol',
        target: `${res.file}:${targets.join(',')}`,
        ...fileBaseline(ws.rootDir, res.file, text),
        returnedText: text,
        returnedChars: text.length,
        durationMs: Date.now() - started,
      });
      return {
        content: [{ type: 'text' as const, text }],
      };
    }),
  );

  if (canEdit) registerTool(
    'edit_symbol',
    {
      description: 'Replace declaration by read_symbol hash',
      annotations: {
        destructiveHint: false,
        openWorldHint: false,
      },
      inputSchema: mcpInput({
        file: z.string(),
        symbol: z.string(),
        expected_hash: z.string(),
        replacement: z.string(),
        root: z.string().optional(),
      }),
    },
    ({ file, symbol, expected_hash, replacement, root }) => track(async () => {
      const started = Date.now();
      const ws = getWorkspace(root);
      await ws.index.ensureIndexed();
      await editSymbol(ws.symbolStore, {
        rootDir: ws.rootDir, file, symbol, expectedHash: expected_hash, replacement,
      }, (target) => ws.index.refreshFile(target));
      const text = formatEdit(file, symbol);
      safeRecord(ws.telemetryStore, {
        tool: 'edit_symbol',
        target: `${file}#${symbol}`,
        baselineText: text,
        baselineChars: text.length,
        returnedText: text,
        returnedChars: text.length,
        durationMs: Date.now() - started,
      });
      return { content: [{ type: 'text', text }] };
    }),
  );

  if (canEdit) registerTool(
    'edit_symbols',
    {
      description: 'Verified edits with rollback',
      inputSchema: mcpInput({
        edits: z.array(z.object({
          file: z.string(),
          symbol: z.string(),
          expected_hash: z.string(),
          replacement: z.string(),
        })).min(1),
        verify_command: z.string().optional(),
        root: z.string().optional(),
      }),
    },
    ({ edits, verify_command, root }) => track(async () => {
      const started = Date.now();
      const ws = getWorkspace(root);
      await ws.index.ensureIndexed();
      await editSymbols(ws.symbolStore, edits.map(({ expected_hash, ...edit }) => ({
        ...edit, rootDir: ws.rootDir, expectedHash: expected_hash,
      })), verify_command === undefined
        ? undefined
        : () => runVerifier(verify_command, ws.rootDir));
      const text = formatEdits(edits.length, !!verify_command);
      safeRecord(ws.telemetryStore, {
        tool: 'edit_symbols',
        target: edits.map(({ file, symbol }) => `${file}#${symbol}`).join(','),
        baselineText: text,
        baselineChars: text.length,
        returnedText: text,
        returnedChars: text.length,
        durationMs: Date.now() - started,
      });
      return { content: [{ type: 'text', text }] };
    }),
  );

  if (!minimal) registerTool(
    'find_references',
    {
      annotations: readOnlyAnnotations,
      inputSchema: mcpInput({
        symbol: z.string(),
        file: z.string().optional(),
        limit: toolInteger(1).optional(),
        root: z.string().optional(),
      }),
    },
    ({ symbol, file, limit, root }) => track(async () => {
      const started = Date.now();
      const ws = getWorkspace(root);
      await ws.index.ensureIndexed();
      const res = findReferences(ws.symbolStore, { symbol, file, limit });
      safeRecord(ws.telemetryStore, {
        tool: 'find_references',
        target: symbol,
        baselineText: res.content,
        baselineChars: res.content.length,
        returnedText: res.content,
        returnedChars: res.content.length,
        durationMs: Date.now() - started,
      });
      return { content: [{ type: 'text', text: res.content }] };
    }),
  );

  const batchBudget = new SessionBudgetTracker();
  const batchDeps = (ws: ReturnType<typeof getWorkspace>) => ({
    budget: batchBudget,
    rootDir: ws.rootDir,
    sessionId,
    symbolStore: ws.symbolStore,
    artifactStore: ws.artifactStore,
    telemetryStore: ws.telemetryStore,
    refreshFile: (target: string) => ws.index.refreshFile(target),
  });
  if (profile === 'batch') server.registerTool(
    'batch_query',
    {
      description: 'Run a read-only batch of repo_map, symbol_outline, read_symbol, find_references, or fetch_chunk steps in one call.',
      annotations: readOnlyAnnotations,
      inputSchema: mcpInput(batchQuerySchema.shape),
    },
    ({ steps, root }) => track(async () => {
      const ws = getWorkspace(root);
      await ws.index.ensureIndexed();
      const text = await runBatchQuery(batchDeps(ws), { steps, root });
      return { content: [{ type: 'text', text }] };
    }),
  );

  if (profile === 'batch' && adaptive.adaptiveNavigation) server.registerTool(
    'adaptive_navigation',
    {
      description: 'Select and execute read-only navigation steps from intent, retrieval confidence and remaining token budget.',
      annotations: readOnlyAnnotations,
      inputSchema: mcpInput(adaptiveNavigationSchema.shape),
    },
    (input) => track(async () => {
      const ws = getWorkspace(input.root);
      await ws.index.ensureIndexed();
      const text = await runAdaptiveNavigation(batchDeps(ws), input);
      return { content: [{ type: 'text', text }] };
    }),
  );

  if (profile === 'batch' && adaptive.scopedFederation) registerTool('federation_lookup', {
    description: 'Resolve a declared repository path or qualified evidence ID.',
    annotations: readOnlyAnnotations,
    inputSchema: mcpInput(federationLookupSchema.shape),
  }, input => ({ content: [{ type: 'text', text: JSON.stringify(federationLookup(input)) }] }));

  if (profile === 'batch' && adaptive.coordinatedWorkingSets && !readOnly) registerTool('working_set', {
    description: 'Coordinate scoped evidence leases and validated metadata reuse.',
    annotations: { openWorldHint: false },
    inputSchema: mcpInput(workingSetSchema.shape),
  }, input => ({ content: [{ type: 'text', text: JSON.stringify(runWorkingSet(getWorkspace().db, input)) }] }));

  return server;
}
