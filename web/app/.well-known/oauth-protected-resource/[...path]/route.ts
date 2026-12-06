import { auth } from '../../../../lib/mcp-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  return auth.handler(request);
}

export async function HEAD(request: Request) {
  return auth.handler(request);
}
