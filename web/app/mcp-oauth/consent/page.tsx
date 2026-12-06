import { verifyOAuthQueryParams } from '@better-auth/oauth-provider';
import { auth } from '../../../lib/mcp-auth';
import ConsentForm from './consent-form';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function verifiedQuery(requestUrl: string) {
  const params = new URL(requestUrl).searchParams;
  const signed = new Set(['sig', 'ba_param', ...params.getAll('ba_param')]);
  const query = new URLSearchParams([...params].filter(([key]) => signed.has(key))).toString();
  const { secret } = await auth.$context;
  if (!(await verifyOAuthQueryParams(query, secret))) return null;
  return query;
}

export default async function ConsentPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const queryString = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string') queryString.append(key, value);
    else value?.forEach(item => queryString.append(key, item));
  }
  const url = `http://local/mcp-oauth/consent?${queryString}`;
  const oauthQuery = await verifiedQuery(url);
  if (!oauthQuery) {
    return <main style={{ maxWidth: 520, margin: '5rem auto', fontFamily: 'system-ui' }}><h1>Invalid authorization request</h1><p>The signed MCP OAuth query could not be verified.</p></main>;
  }
  const params = new URLSearchParams(oauthQuery);
  return (
    <main style={{ maxWidth: 520, margin: '5rem auto', fontFamily: 'system-ui', padding: '1rem' }}>
      <h1>Allow MCP access?</h1>
      <p>The client is asking to call the Otter Ops MCP tools.</p>
      <p><strong>Scopes:</strong> {params.get('scope') ?? 'mcp:tools'}</p>
      <ConsentForm oauthQuery={oauthQuery} scope={params.get('scope') ?? 'openid profile email offline_access mcp:tools'} />
    </main>
  );
}
