import { describe, it, expect } from 'vitest';
import type { Tool } from '@modelcontextprotocol/sdk/types.js';
import { collapseToolSchemas, resolveCollapsedCall } from '../src/proxy/tool-schemas.js';

describe('MCP Proxy Verb-Dispatch (v4.6)', () => {
  it('collapses multi-domain upstream tools by >50% and resolves verbs back to original names', () => {
    const upstream: Tool[] = [];
    for (const domain of ['github', 'notion', 'slack']) {
      for (const verb of ['list_items', 'get_item', 'create_item', 'delete_item']) {
        upstream.push({
          name: `${domain}_${verb}`,
          description: `Perform ${verb} on ${domain} with full validation and detailed response formatting.`,
          inputSchema: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Target resource identifier' },
              payload: { type: 'object', description: 'Optional request body' },
            },
            required: ['id'],
          },
        });
      }
    }

    const rawBytes = JSON.stringify(upstream).length;
    const registry = collapseToolSchemas(upstream);
    const collapsedBytes = JSON.stringify(registry.tools).length;

    expect(registry.tools).toHaveLength(3);
    expect(collapsedBytes).toBeLessThan(rawBytes * 0.5);

    expect(resolveCollapsedCall(registry, 'github', 'create_item', { id: '1' })).toEqual({
      toolName: 'github_create_item',
      args: { id: '1' },
    });
    expect(resolveCollapsedCall(registry, 'github', 'help')).toEqual({
      help: ['list_items', 'get_item', 'create_item', 'delete_item'],
    });
  });
});
