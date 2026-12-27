import { CallToolRequestParamsSchema, ToolSchema, type Tool } from '@modelcontextprotocol/sdk/types.js';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { safeFragmentEnd } from '../tools/response-budget.js';

export const FETCH_TOOL_NAME = 'fetch_chunk';
const UPSTREAM_PREFIX = 'contextplane_upstream_';

export const fetchArguments = z.object({
  artifact_id: z.string(),
  query: z.string().optional(),
  line_range: z.union([z.string(), z.tuple([z.number(), z.number()])]).optional(),
  context_lines: z.number().int().min(0).optional(),
  max_lines: z.number().int().positive().optional(),
  cursor: z.string().optional(),
});

export const fetchTool: Tool = {
  name: FETCH_TOOL_NAME,
  description: 'Fetch gateway artifact lines by query or line_range. Repeat the arguments with cursor to continue.',
  inputSchema: ToolSchema.shape.inputSchema.parse(z.toJSONSchema(fetchArguments, { target: 'draft-7' })),
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
};

const pointerSchema = {
  type: 'object',
  properties: { artifact_id: { type: 'string' }, uri: { type: 'string' } },
  required: ['artifact_id', 'uri'],
  additionalProperties: false,
};

export function upstreamCallParams(params: unknown) {
  const parsed = CallToolRequestParamsSchema.safeParse(params);
  if (!parsed.success) return;
  const { name } = parsed.data;
  return {
    name,
    upstreamName: name.startsWith(UPSTREAM_PREFIX) ? name.slice(UPSTREAM_PREFIX.length) : name,
    arguments: parsed.data.arguments,
  };
}

function compactDescription(description: string, limit: number): string {
  const compact = description.replace(/\s+/gu, ' ').trim();
  return compact.length <= limit ? compact : compact.slice(0, safeFragmentEnd(compact, limit - 1)) + '…';
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

const schemaMaps = ['properties', 'patternProperties', '$defs', 'definitions', 'dependentSchemas', 'dependencies'];
const schemaChildren = [
  'items', 'additionalItems', 'additionalProperties', 'unevaluatedItems', 'unevaluatedProperties',
  'contains', 'propertyNames', 'not', 'if', 'then', 'else', 'contentSchema',
  'allOf', 'anyOf', 'oneOf', 'prefixItems',
];

function compactSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(compactSchema);
  if (!isObject(value)) return value;
  const schema = { ...value };
  if (typeof schema.description === 'string') schema.description = compactDescription(schema.description, 160);
  for (const key of schemaMaps) {
    const map = schema[key];
    if (isObject(map)) {
      schema[key] = Object.fromEntries(Object.entries(map).map(([name, child]) => [name, compactSchema(child)]));
    }
  }
  for (const key of schemaChildren) {
    if (Object.hasOwn(schema, key)) schema[key] = compactSchema(schema[key]);
  }
  return schema;
}

export function gatewayTool(tool: Tool, shrinkSchemas: boolean): Tool {
  const { name, description, inputSchema, outputSchema } = tool;
  const exposed = { ...tool };
  if (name === FETCH_TOOL_NAME || name.startsWith(UPSTREAM_PREFIX)) exposed.name = UPSTREAM_PREFIX + name;
  if (shrinkSchemas) {
    if (description !== undefined) exposed.description = compactDescription(description, 320);
    exposed.inputSchema = compactSchema(inputSchema) as Tool['inputSchema'];
  }
  if (outputSchema) {
    const original = shrinkSchemas ? compactSchema(outputSchema) as typeof outputSchema : outputSchema;
    // Keep fragment references relative to the upstream schema inside the new union.
    const schemaId = createHash('sha256').update(JSON.stringify([name, original])).digest('hex');
    exposed.outputSchema = {
      type: 'object',
      anyOf: [{ $id: `urn:contextplane:schema:${schemaId}`, ...original }, pointerSchema],
    };
  }
  return exposed;
}

export interface CollapsedToolRegistry {
  tools: Tool[];
  routes: Map<string, Map<string, string>>;
}

export function collapseToolSchemas(tools: Tool[]): CollapsedToolRegistry {
  const groups = new Map<string, Array<{ verb: string; tool: Tool }>>();
  for (const tool of tools) {
    const sep = tool.name.search(/[_-]/);
    const domain = sep > 0 ? tool.name.slice(0, sep) : tool.name;
    const verb = sep > 0 ? tool.name.slice(sep + 1) : 'run';
    const list = groups.get(domain) ?? [];
    list.push({ verb, tool });
    groups.set(domain, list);
  }

  const collapsed: Tool[] = [];
  const routes = new Map<string, Map<string, string>>();
  for (const [domain, entries] of groups) {
    const verbs = new Set(entries.map(entry => entry.verb));
    if (entries.length === 1 || verbs.size !== entries.length || verbs.has('help') ||
        domain === FETCH_TOOL_NAME || domain.startsWith(UPSTREAM_PREFIX)) {
      collapsed.push(...entries.map(entry => entry.tool));
      continue;
    }
    const verbMap = new Map<string, string>();
    for (const e of entries) verbMap.set(e.verb, e.tool.name);
    routes.set(domain, verbMap);
    collapsed.push({
      name: domain,
      description: `Domain router for ${domain} (${entries.length} operations; pass verb='help' for details).`,
      inputSchema: {
        type: 'object',
        properties: {
          verb: { type: 'string', enum: [...verbMap.keys(), 'help'] },
          args: { type: 'object' },
        },
        required: ['verb'],
      },
    });
  }
  return { tools: collapsed, routes };
}

export function resolveCollapsedCall(
  registry: CollapsedToolRegistry,
  domain: string,
  verb: string,
  args: Record<string, unknown> = {},
): { toolName: string; args: Record<string, unknown> } | { help: string[] } {
  const verbMap = registry.routes.get(domain);
  if (!verbMap) return { toolName: domain, args };
  if (verb === 'help') return { help: [...verbMap.keys()] };
  const target = verbMap.get(verb);
  if (!target) throw new Error(`Unknown verb "${verb}" for domain "${domain}"`);
  return { toolName: target, args };
}
