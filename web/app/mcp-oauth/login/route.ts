import { createServerAuth } from '@aws-amplifygen3/auth-js/server';
import { createHmac } from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { auth, mcpAuthBasePath } from '../../../lib/mcp-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const secret = process.env.MCP_OAUTH_SECRET ?? process.env.BETTER_AUTH_SECRET ?? 'otter-ops-local-development-secret';

function signInRedirect(request: Request) {
  const url = new URL('/mcp-sign-in', request.url);
  url.searchParams.set('next', new URL(request.url).toString());
  return NextResponse.redirect(url);
}

async function passwordEndpoint(request: Request, path: 'sign-in' | 'sign-up', email: string, password: string, name: string) {
  const url = new URL(request.url);
  const endpoint = new URL(`${mcpAuthBasePath}/${path}/email`, url.origin);
  return auth.handler(new Request(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: url.origin,
    },
    body: JSON.stringify({ email, password, name }),
  }));
}

function copyCookies(from: Response, to: NextResponse) {
  const getSetCookie = (from.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie?.bind(from.headers);
  for (const cookie of getSetCookie?.() ?? []) to.headers.append('set-cookie', cookie);
}

export async function GET(request: Request) {
  if (!process.env.AMPLIFY_BACKEND_URL || !process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY) return signInRedirect(request);

  const managedAuth = createServerAuth({
    baseUrl: `${process.env.AMPLIFY_BACKEND_URL}/auth`,
    publishableKey: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
    cookies: await cookies(),
  });
  const { data } = await managedAuth.getUser();
  const managedUser = data?.user as { email?: string; name?: string } | undefined;
  if (!managedUser?.email) return signInRedirect(request);

  const password = createHmac('sha256', secret).update(`mcp-oauth:${managedUser.email}`).digest('hex');
  const name = managedUser.name ?? managedUser.email;
  let response = await passwordEndpoint(request, 'sign-in', managedUser.email, password, name);
  if (!response.ok) {
    response = await passwordEndpoint(request, 'sign-up', managedUser.email, password, name);
  }
  if (!response.ok) {
    const url = new URL('/mcp-sign-in', request.url);
    url.searchParams.set('error', 'mcp_oauth_bridge');
    url.searchParams.set('next', new URL(request.url).toString());
    return NextResponse.redirect(url);
  }

  const loginUrl = new URL(request.url);
  const authorizeUrl = new URL(`${mcpAuthBasePath}/oauth2/authorize`, loginUrl.origin);
  authorizeUrl.search = loginUrl.search;
  const redirect = NextResponse.redirect(authorizeUrl, 303);
  copyCookies(response, redirect);
  return redirect;
}
