import { describe, expect, it } from 'vitest';
import { apiTargets } from './api-targets';

describe('apiTargets', () => {
  it('lists the HTTP API first, then the REST API, without trailing slashes', () => {
    const targets = apiTargets({ http: 'https://abc.execute-api.us-east-1.amazonaws.com/', rest: ' https://def.execute-api.us-east-1.amazonaws.com/prod/ ' });
    expect(targets.map(target => [target.kind, target.url])).toEqual([
      ['http', 'https://abc.execute-api.us-east-1.amazonaws.com'],
      ['rest', 'https://def.execute-api.us-east-1.amazonaws.com/prod'],
    ]);
  });
  it('ignores the single-API fallback when either comparison URL is set', () => {
    expect(apiTargets({ rest: 'https://def.example/prod', fallback: 'http://localhost:4000' }).map(target => target.kind)).toEqual(['rest']);
  });
  it('labels a single fallback URL by its path', () => {
    expect(apiTargets({ fallback: 'http://localhost:4000' })[0]).toMatchObject({ kind: 'http', url: 'http://localhost:4000' });
    expect(apiTargets({ fallback: 'https://def.example/prod/' })[0]).toMatchObject({ kind: 'rest', url: 'https://def.example/prod' });
  });
  it('returns nothing when no API URL is configured', () => {
    expect(apiTargets({ http: ' ', fallback: '' })).toEqual([]);
  });
});
