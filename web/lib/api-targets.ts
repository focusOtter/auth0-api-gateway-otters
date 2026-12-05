export type ApiKind = 'http' | 'rest';
export type ApiTarget = { kind: ApiKind; label: string; url: string; notes: string[] };

const details: Record<ApiKind, Omit<ApiTarget, 'url'>> = {
  http: { kind: 'http', label: 'HTTP API', notes: ['JWT authorizer, built in', 'Gateway handles CORS', 'Claims at authorizer.jwt.claims'] },
  rest: { kind: 'rest', label: 'REST API', notes: ['JWT authorizer, new for REST', 'Lambda returns CORS headers', 'Claims at authorizer.claims'] },
};

const clean = (url?: string) => url?.trim().replace(/\/+$/, '') || undefined;

// A REST API URL carries its stage (/prod); an HTTP API default stage has no path.
const guessKind = (url: string): ApiKind => (new URL(url).pathname.replace(/\/+$/, '') ? 'rest' : 'http');

export function apiTargets(env: { http?: string; rest?: string; fallback?: string }): ApiTarget[] {
  const http = clean(env.http);
  const rest = clean(env.rest);
  const targets: ApiTarget[] = [];
  if (http) targets.push({ ...details.http, url: http });
  if (rest) targets.push({ ...details.rest, url: rest });
  const fallback = clean(env.fallback);
  if (!targets.length && fallback) targets.push({ ...details[guessKind(fallback)], url: fallback });
  return targets;
}
