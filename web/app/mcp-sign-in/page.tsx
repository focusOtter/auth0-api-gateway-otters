'use client';

import { createClient } from '@aws-amplifygen3/backend-client-js';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';

function McpSignInContent() {
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get('next') ?? '/';
  const next = useMemo(() => {
    if (rawNext.startsWith('/')) return rawNext;
    try {
      const url = new URL(rawNext);
      return typeof window !== 'undefined' && url.host === window.location.host ? rawNext : '/';
    } catch {
      return '/';
    }
  }, [rawNext]);
  const initialError = params.get('error');
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(initialError ? 'Could not start MCP authorization.' : '');
  const [busy, setBusy] = useState(false);

  const backend = useMemo(() => {
    const url = process.env.AMPLIFY_BACKEND_URL;
    const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
    if (!url || !key) return null;
    return createClient(url, key, { auth: { sessionStore: 'cookie' } });
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!backend) {
      setError('The Amplify backend is not configured for this deployment.');
      return;
    }
    setBusy(true);
    setError('');
    const result = mode === 'sign-up'
      ? await backend.auth.signUp.email({ email, password, name: email })
      : await backend.auth.signIn.email({ email, password });
    setBusy(false);
    if (result.error) {
      setError(result.error.message ?? 'Sign-in failed.');
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <main style={{ maxWidth: 420, margin: '5rem auto', fontFamily: 'system-ui', padding: '1rem' }}>
      <h1>Authorize Otter Ops MCP</h1>
      <p>Sign in with the Amplify-managed account for this preview before consenting to MCP access.</p>
      <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
        <label>
          Email
          <input required type="email" value={email} onChange={e => setEmail(e.target.value)} style={{ display: 'block', width: '100%' }} />
        </label>
        <label>
          Password
          <input required type="password" value={password} onChange={e => setPassword(e.target.value)} style={{ display: 'block', width: '100%' }} />
        </label>
        {error ? <p role="alert" style={{ color: '#b00020' }}>{error}</p> : null}
        <button disabled={busy} type="submit">{busy ? 'Signing in…' : mode === 'sign-in' ? 'Sign in' : 'Create account'}</button>
      </form>
      <button type="button" onClick={() => setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')} style={{ marginTop: 16 }}>
        {mode === 'sign-in' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
      </button>
    </main>
  );
}

export default function McpSignInPage() {
  return <Suspense fallback={null}><McpSignInContent /></Suspense>;
}
