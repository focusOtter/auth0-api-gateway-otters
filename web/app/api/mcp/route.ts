import { createMcpHandler } from 'mcp-handler';
import { z } from 'zod';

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

export { handler as GET, handler as POST };
