import { requireMcpAuth } from '@better-auth/mcp';
import { createMcpHandler } from 'mcp-handler';
import { z } from 'zod';
import { auth, mcpResource } from '../../../lib/mcp-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const facts = [
  'Sea otters hold paws while resting so they do not drift apart.',
  'An otter’s favorite rock can double as a shellfish-opening tool.',
  'A group of resting otters is called a raft.',
];

const handler = createMcpHandler(
  server => {
    server.registerTool(
      'list_otter_facts',
      {
        title: 'List otter facts',
        description: 'List the public otter facts shown by Otter Ops.',
        outputSchema: z.object({ facts: z.array(z.string()) }),
      },
      async () => ({
        content: [{ type: 'text', text: facts.join('\n') }],
        structuredContent: { facts },
      }),
    );

    server.registerTool(
      'random_otter_fact',
      {
        title: 'Random otter fact',
        description: 'Return one random public otter fact.',
        outputSchema: z.object({ fact: z.string() }),
      },
      async () => {
        const fact = facts[Math.floor(Math.random() * facts.length)];
        return {
          content: [{ type: 'text', text: fact }],
          structuredContent: { fact },
        };
      },
    );

    server.registerResource(
      'otter-facts',
      'otter://facts',
      {
        title: 'Otter facts',
        description: 'The public otter facts shown by Otter Ops.',
        mimeType: 'application/json',
      },
      async uri => ({
        contents: [{ uri: uri.href, text: JSON.stringify({ facts }, null, 2) }],
      }),
    );
  },
  {
    serverInfo: { name: 'otter-ops-facts', version: '1.0.0' },
  },
);

const maxMcpBodyBytes = 64 * 1024;

async function tooLargeResponse(request: Request, reader?: ReadableStreamDefaultReader<Uint8Array>) {
  if (reader) await reader.cancel().catch(() => {});
  else await request.body?.cancel().catch(() => {});
  return Response.json(
    { error: `MCP request bodies are limited to ${maxMcpBodyBytes} bytes.` },
    { status: 413, headers: { connection: 'close' } },
  );
}

async function limitedRequest(request: Request) {
  if (request.method !== 'POST') return request;

  const declaredLength = Number(request.headers.get('content-length') ?? 0);
  if (declaredLength > maxMcpBodyBytes) return tooLargeResponse(request);
  if (!request.body) return request;

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxMcpBodyBytes) return tooLargeResponse(request, reader);
    chunks.push(value);
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new Request(request.url, {
    method: request.method,
    headers: request.headers,
    body,
  });
}

async function limitedHandler(request: Request) {
  const limited = await limitedRequest(request);
  if (limited instanceof Response) return limited;
  return handler(limited);
}

const protectedHandler = requireMcpAuth(
  auth,
  request => limitedHandler(request),
  { resource: mcpResource, requiredScopes: ['mcp:tools'] },
);

export { protectedHandler as GET, protectedHandler as POST };
