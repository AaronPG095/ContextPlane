import { ToolSchema, type Tool } from '@modelcontextprotocol/sdk/types.js';
import { getQuickJS, type QuickJSContext, type QuickJSHandle } from 'quickjs-emscripten';
import { z } from 'zod';
import { safeFragmentEnd } from '../tools/response-budget.js';

export const SEARCH_TOOLS_NAME = 'search_tools';
export const EXECUTE_CODE_NAME = 'execute_code';

const DEFAULT_TIMEOUT_MS = 15_000;
const MAX_TIMEOUT_MS = 30_000;
const MEMORY_LIMIT_BYTES = 32 * 1024 * 1024;
const MAX_TOOL_CALLS_PER_RUN = 50;
const MAX_LOG_LINES = 50;
const MAX_LOG_CHARS = 8192;

export const searchToolsArguments = z.object({
  query: z.string(),
  limit: z.number().int().min(1).max(30).optional(),
});

export const executeCodeArguments = z.object({
  code: z.string().min(1),
  timeout_ms: z.number().int().min(100).max(MAX_TIMEOUT_MS).optional(),
});

export const searchToolsTool: Tool = {
  name: SEARCH_TOOLS_NAME,
  description: 'Search upstream MCP tools by keyword and return compact TypeScript signatures.',
  inputSchema: ToolSchema.shape.inputSchema.parse(z.toJSONSchema(searchToolsArguments, { target: 'draft-7' })),
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
};

export const executeCodeTool: Tool = {
  name: EXECUTE_CODE_NAME,
  description:
    'Execute async JavaScript in an isolated QuickJS-WASM sandbox with `mcp.call(name, args)` and `mcp.<tool>(args)`. Use `return` to emit the final result.',
  inputSchema: ToolSchema.shape.inputSchema.parse(z.toJSONSchema(executeCodeArguments, { target: 'draft-7' })),
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
};

const MUTATING_PREFIX_RE =
  /^(?:create|update|delete|remove|drop|destroy|write|edit|patch|put|post|insert|upsert|append|move|rename|archive|restore|cancel|send|publish|deploy|merge|push|commit|set|add|apply|resolve|trigger|exec|run)(?:[_-]|$)/i;
const MUTATING_SEGMENT_RE =
  /(?:[_-])(?:create|update|delete|remove|destroy|write|edit|patch|insert|upsert|append|move|rename|archive|restore|cancel|send|publish|deploy|merge|push|commit)(?:[_-]|$)/i;

export function isMutatingTool(tool: Tool): boolean {
  if (tool.annotations?.destructiveHint === true) return true;
  if (tool.annotations?.readOnlyHint === true) return false;
  return MUTATING_PREFIX_RE.test(tool.name) || MUTATING_SEGMENT_RE.test(tool.name);
}

function compactText(text: string, maxLen: number): string {
  const oneLine = text.replace(/\s+/gu, ' ').trim();
  if (oneLine.length <= maxLen) return oneLine;
  return oneLine.slice(0, safeFragmentEnd(oneLine, maxLen - 1)) + '…';
}

function schemaTypeToTs(schema: unknown): string {
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) return 'unknown';
  const obj = schema as Record<string, unknown>;
  if (Array.isArray(obj.enum) && obj.enum.length > 0) {
    return obj.enum.map((v) => JSON.stringify(v)).join(' | ');
  }
  if (Array.isArray(obj.anyOf)) return obj.anyOf.map(schemaTypeToTs).join(' | ');
  if (Array.isArray(obj.oneOf)) return obj.oneOf.map(schemaTypeToTs).join(' | ');
  if (obj.type === 'array') return `${schemaTypeToTs(obj.items)}[]`;
  if (obj.type === 'integer') return 'number';
  if (obj.type === 'string' || obj.type === 'number' || obj.type === 'boolean' || obj.type === 'null') {
    return obj.type;
  }
  if (obj.type === 'object' || (obj.properties && typeof obj.properties === 'object')) {
    const props = (obj.properties ?? {}) as Record<string, unknown>;
    const required = new Set(Array.isArray(obj.required) ? obj.required.filter((r): r is string => typeof r === 'string') : []);
    const entries = Object.entries(props);
    if (entries.length === 0) return 'Record<string, unknown>';
    const fields = entries.map(([k, v]) => {
      const opt = required.has(k) ? '' : '?';
      const safeKey = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
      return `${safeKey}${opt}: ${schemaTypeToTs(v)}`;
    });
    return `{ ${fields.join('; ')} }`;
  }
  return 'unknown';
}

function safeMethodAlias(name: string): string | null {
  const normalized = name.replace(/-/gu, '_');
  if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(normalized) && normalized !== 'call') {
    return normalized;
  }
  return null;
}

export function renderToolTypeSignature(tool: Tool): string {
  const desc = tool.description ? compactText(tool.description, 160) : 'No description.';
  const access = isMutatingTool(tool) ? 'mutating' : 'read-only';
  const argsType = schemaTypeToTs(tool.inputSchema);
  const alias = safeMethodAlias(tool.name);
  const aliasLine = alias ? `\nmcp.${alias}(args: ${argsType}): Promise<unknown>;` : '';
  return `/** ${desc} */\n// [${access}]\nmcp.call(${JSON.stringify(tool.name)}, args: ${argsType}): Promise<unknown>;${aliasLine}`;
}

export function searchCatalog(tools: Tool[], query: string, limit = 10): string {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const scored = tools.map((tool, idx) => {
    if (terms.length === 0) return { tool, score: 1, idx };
    const name = tool.name.toLowerCase();
    const desc = (tool.description ?? '').toLowerCase();
    const props = tool.inputSchema?.properties && typeof tool.inputSchema.properties === 'object'
      ? Object.keys(tool.inputSchema.properties).join(' ').toLowerCase()
      : '';
    let score = 0;
    for (const term of terms) {
      if (name === term) score += 10;
      else if (name.includes(term)) score += 5;
      if (desc.includes(term)) score += 2;
      if (props.includes(term)) score += 2;
    }
    return { tool, score, idx };
  });

  const matched = scored.filter((entry) => entry.score > 0);
  matched.sort((a, b) => b.score - a.score || a.idx - b.idx);
  const top = matched.slice(0, limit);
  if (top.length === 0) {
    return `Matched 0 of ${tools.length} upstream tool(s) for query ${JSON.stringify(query)}.`;
  }
  const signatures = top.map((entry) => renderToolTypeSignature(entry.tool)).join('\n\n');
  return `Matched ${matched.length} of ${tools.length} upstream tool(s) (showing ${top.length}):\n\n${signatures}`;
}

function jsToHandle(vm: QuickJSContext, value: unknown): QuickJSHandle {
  if (value === undefined) return vm.undefined;
  if (value === null) return vm.null;
  if (typeof value === 'boolean') return value ? vm.true : vm.false;
  if (typeof value === 'number') return vm.newNumber(value);
  if (typeof value === 'string') return vm.newString(value);
  const json = JSON.stringify(value);
  if (json === undefined) return vm.undefined;
  const parsed = vm.evalCode(`(${json})`);
  if (parsed.error) {
    parsed.error.dispose();
    return vm.newString(String(value));
  }
  return parsed.value;
}

export interface ExecuteSandboxedCodeOptions {
  code: string;
  tools: Tool[];
  allowWrites: boolean;
  timeoutMs?: number;
  callUpstream: (name: string, args: Record<string, unknown>) => Promise<unknown>;
}

export interface ExecuteSandboxedCodeResult {
  value: unknown;
  logs: string[];
  toolCalls: number;
}

export async function executeSandboxedCode(
  options: ExecuteSandboxedCodeOptions,
): Promise<ExecuteSandboxedCodeResult> {
  const { code, tools, allowWrites, callUpstream } = options;
  const timeoutMs = Math.min(Math.max(options.timeoutMs ?? DEFAULT_TIMEOUT_MS, 100), MAX_TIMEOUT_MS);
  const toolMap = new Map(tools.map((tool) => [tool.name, tool]));

  const QuickJS = await getQuickJS();
  const runtime = QuickJS.newRuntime();
  const deadline = Date.now() + timeoutMs;
  runtime.setMemoryLimit(MEMORY_LIMIT_BYTES);
  runtime.setInterruptHandler(() => Date.now() > deadline);

  const vm = runtime.newContext();
  const logs: string[] = [];
  let logChars = 0;
  let toolCalls = 0;
  let disposed = false;
  const inflight = new Set<Promise<void>>();
  const pendingDeferreds = new Set<{ dispose: () => void }>();

  try {
    // Console capture
    const consoleObj = vm.newObject();
    const logFn = vm.newFunction('log', (...args) => {
      if (logs.length >= MAX_LOG_LINES || logChars >= MAX_LOG_CHARS) return;
      const line = args
        .map((handle) => {
          const dumped = vm.dump(handle);
          return typeof dumped === 'string' ? dumped : JSON.stringify(dumped);
        })
        .join(' ');
      const remaining = MAX_LOG_CHARS - logChars;
      const clipped = line.length <= remaining ? line : line.slice(0, remaining) + '…';
      logs.push(clipped);
      logChars += clipped.length;
    });
    vm.setProp(consoleObj, 'log', logFn);
    vm.setProp(vm.global, 'console', consoleObj);
    logFn.dispose();
    consoleObj.dispose();

    // mcp.call(name, args) + safe aliases
    const invokeMcpTool = (toolName: unknown, rawArgs: unknown): QuickJSHandle => {
      const deferred = vm.newPromise();

      const rejectDeferred = (message: string) => {
        const errHandle = vm.newError(message);
        deferred.reject(errHandle);
        errHandle.dispose();
      };

      if (typeof toolName !== 'string' || !toolMap.has(toolName)) {
        rejectDeferred(`Unknown upstream tool: ${String(toolName)}`);
        return deferred.handle;
      }
      const tool = toolMap.get(toolName)!;
      if (!allowWrites && isMutatingTool(tool)) {
        rejectDeferred(`Policy blocked mutating tool "${toolName}" in read-only Code Mode. Pass --allow-writes to enable.`);
        return deferred.handle;
      }
      if (toolCalls >= MAX_TOOL_CALLS_PER_RUN) {
        rejectDeferred(`Exceeded max ${MAX_TOOL_CALLS_PER_RUN} upstream tool calls per execute_code run.`);
        return deferred.handle;
      }
      if (rawArgs !== undefined && (rawArgs === null || typeof rawArgs !== 'object' || Array.isArray(rawArgs))) {
        rejectDeferred(`Tool arguments for "${toolName}" must be an object.`);
        return deferred.handle;
      }

      toolCalls++;
      pendingDeferreds.add(deferred);
      const op = callUpstream(toolName, (rawArgs as Record<string, unknown>) ?? {})
        .then((res) => {
          if (disposed) return;
          const handle = jsToHandle(vm, res);
          deferred.resolve(handle);
          handle.dispose();
        })
        .catch((err) => {
          if (disposed) return;
          rejectDeferred(err instanceof Error ? err.message : String(err));
        })
        .finally(() => {
          pendingDeferreds.delete(deferred);
          inflight.delete(op);
          if (!disposed) runtime.executePendingJobs();
        });
      inflight.add(op);
      return deferred.handle;
    };

    const mcpObj = vm.newObject();
    const callFn = vm.newFunction('call', (nameHandle, argsHandle) => {
      return invokeMcpTool(vm.dump(nameHandle), argsHandle ? vm.dump(argsHandle) : {});
    });
    vm.setProp(mcpObj, 'call', callFn);

    for (const tool of tools) {
      const alias = safeMethodAlias(tool.name);
      if (!alias) continue;
      const aliasFn = vm.newFunction(alias, (argsHandle) => {
        return invokeMcpTool(tool.name, argsHandle ? vm.dump(argsHandle) : {});
      });
      vm.setProp(mcpObj, alias, aliasFn);
      aliasFn.dispose();
    }

    vm.setProp(vm.global, 'mcp', mcpObj);
    callFn.dispose();
    mcpObj.dispose();

    const wrapped = `(async () => {\n${code}\n})().then((v) => { globalThis.__cm_done = true; globalThis.__cm_val = v; }, (e) => { globalThis.__cm_done = true; globalThis.__cm_err = e && e.message ? e.message : String(e); });`;
    const evalResult = vm.evalCode(wrapped, 'execute_code.js');
    if (evalResult.error) {
      const errObj = vm.dump(evalResult.error);
      evalResult.error.dispose();
      const msg = typeof errObj === 'object' && errObj !== null && 'message' in errObj
        ? String((errObj as { message: unknown }).message)
        : String(errObj);
      throw new Error(`Sandbox syntax/runtime error: ${msg}`);
    }
    evalResult.value.dispose();

    // Pump QuickJS microtasks + host async calls until settled or timed out.
    while (true) {
      const jobs = runtime.executePendingJobs();
      if (jobs.error) {
        const err = vm.dump(jobs.error);
        jobs.error.dispose();
        throw new Error(`Sandbox job error: ${String(err)}`);
      }
      const doneHandle = vm.getProp(vm.global, '__cm_done');
      const isDone = vm.dump(doneHandle) === true;
      doneHandle.dispose();
      if (isDone) break;
      if (Date.now() > deadline) {
        throw new Error(`execute_code timed out after ${timeoutMs}ms.`);
      }
      if (inflight.size > 0) {
        await Promise.race([...inflight, new Promise((r) => setTimeout(r, 10))]);
      } else {
        await new Promise((r) => setTimeout(r, 5));
      }
    }

    const errHandle = vm.getProp(vm.global, '__cm_err');
    const errVal = vm.dump(errHandle);
    errHandle.dispose();
    if (errVal !== undefined) {
      throw new Error(String(errVal));
    }

    const valHandle = vm.getProp(vm.global, '__cm_val');
    const value = vm.dump(valHandle);
    valHandle.dispose();

    return { value, logs, toolCalls };
  } finally {
    disposed = true;
    for (const deferred of pendingDeferreds) {
      try { deferred.dispose(); } catch { /* already disposed */ }
    }
    pendingDeferreds.clear();
    vm.dispose();
    runtime.dispose();
  }
}
