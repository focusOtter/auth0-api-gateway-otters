'use client';

import { useState } from 'react';

export default function ConsentForm({ oauthQuery, scope }: { oauthQuery: string; scope: string }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function answer(accept: boolean) {
    setBusy(true);
    setError('');
    const response = await fetch('/api/mcp-auth/oauth2/consent', {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        accept,
        scope,
        oauth_query: oauthQuery,
      }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.error_description ?? data.error ?? data.message ?? 'Consent failed.');
      return;
    }
    if (data.url) window.location.assign(data.url);
  }

  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      <button disabled={busy} onClick={() => answer(true)}>Allow</button>
      <button disabled={busy} onClick={() => answer(false)}>Deny</button>
      {error ? <p role="alert" style={{ color: '#b00020' }}>{error}</p> : null}
    </div>
  );
}
