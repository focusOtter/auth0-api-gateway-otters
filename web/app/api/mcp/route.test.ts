import { describe, expect, it } from 'vitest';
import { POST } from './route';

async function mcp(method: string, params: unknown = {}) {
  const response = await POST(new Request('http://localhost/api/mcp', {
    method: 'POST',
    headers: {
      accept: 'application/json, text/event-stream',
      'content-type': 'application/json',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  }));
  expect(response.status).toBe(200);
  const text = await response.text();
  const data = text.split('\n').find(line => line.startsWith('data: '))?.slice(6);
  expect(data).toBeTruthy();
  return JSON.parse(data!);
}

describe('MCP route', () => {
  it('initializes a stateless streamable HTTP session', async () => {
    const message = await mcp('initialize', {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'vitest', version: '1.0' },
    });
    expect(message.result.serverInfo).toEqual({ name: 'otter-ops-facts', version: '1.0.0' });
  });

  it('lists and calls the otter fact tools', async () => {
    const list = await mcp('tools/list');
    expect(list.result.tools.map((tool: { name: string }) => tool.name)).toEqual([
      'list_otter_facts',
      'random_otter_fact',
    ]);

    const call = await mcp('tools/call', { name: 'list_otter_facts', arguments: {} });
    expect(call.result.structuredContent.facts).toContain('A group of resting otters is called a raft.');
  });

  it('rejects oversized MCP request bodies before parsing them', async () => {
    const response = await POST(new Request('http://localhost/api/mcp', {
      method: 'POST',
      headers: {
        accept: 'application/json, text/event-stream',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name: 'list_otter_facts', arguments: { padding: 'x'.repeat(70 * 1024) } },
      }),
    }));

    expect(response.status).toBe(413);
  });
});
