import { describe, expect, it } from 'vitest';
import { POST } from './route';

function request(body: unknown) {
  return new Request('http://localhost/api/mcp', {
    method: 'POST',
    headers: {
      accept: 'application/json, text/event-stream',
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}

describe('MCP route', () => {
  it('requires OAuth before initializing the MCP session', async () => {
    const response = await POST(request({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-03-26',
        capabilities: {},
        clientInfo: { name: 'vitest', version: '1.0' },
      },
    }));

    expect(response.status).toBe(401);
    expect(response.headers.get('www-authenticate')).toContain('Bearer');
    expect(response.headers.get('www-authenticate')).toContain('resource_metadata');
    expect(await response.json()).toMatchObject({
      jsonrpc: '2.0',
      error: { code: -32000 },
      id: null,
    });
  });

  it('requires OAuth before rejecting or parsing large MCP request bodies', async () => {
    const response = await POST(request({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name: 'list_otter_facts', arguments: { padding: 'x'.repeat(70 * 1024) } },
    }));

    expect(response.status).toBe(401);
  });
});
