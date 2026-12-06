import { createDatabaseConnector } from '@aws-amplifygen3/db-js';
import { cimd } from '@better-auth/cimd';
import { fetchClientMetadataResource } from '@better-auth/cimd/node';
import { mcp } from '@better-auth/mcp';
import { betterAuth } from 'better-auth';
import { jwt } from 'better-auth/plugins';
import { PostgresDialect } from 'kysely';
import { randomBytes } from 'crypto';
import { Pool } from 'pg';
import type { Pool as PgPool, PoolClient } from 'pg';

class LazyAmplifyPool {
  private poolPromise: Promise<PgPool> | undefined;

  private pool() {
    this.poolPromise ??= createDatabaseConnector().pgConfig().then(config => new Pool(config));
    return this.poolPromise;
  }

  connect(): Promise<PoolClient> {
    return this.pool().then(pool => pool.connect());
  }

  async end() {
    if (this.poolPromise) await (await this.poolPromise).end();
  }
}

const localDatabaseUrl = process.env.MCP_AUTH_DATABASE_URL;
const dialect = new PostgresDialect({
  pool: (localDatabaseUrl
    ? new Pool({ connectionString: localDatabaseUrl })
    : new LazyAmplifyPool()) as PgPool,
});

const appUrl = (process.env.APP_BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
export const mcpResource = `${appUrl}/api/mcp`;
export const mcpAuthBasePath = '/api/mcp-auth';

const configuredSecret = process.env.MCP_OAUTH_SECRET ?? process.env.BETTER_AUTH_SECRET;
if (!configuredSecret && process.env.NODE_ENV === 'production') {
  throw new Error('MCP_OAUTH_SECRET or BETTER_AUTH_SECRET is required in production.');
}
const secret = configuredSecret ?? randomBytes(32).toString('hex');

export const auth = betterAuth({
  appName: 'Otter Ops MCP',
  baseURL: appUrl,
  basePath: mcpAuthBasePath,
  secret,
  disabledPaths: ['/token'],
  emailAndPassword: { enabled: true },
  database: {
    dialect,
    type: 'postgres',
    schemaName: 'mcpauth',
  },
  plugins: [
    jwt({ disableSettingJwtHeader: true }),
    mcp({
      loginPage: '/mcp-oauth/login',
      consentPage: '/mcp-oauth/consent',
      resource: mcpResource,
      scopes: ['openid', 'profile', 'email', 'offline_access', 'mcp:tools'],
      accessTokenExpiresIn: 300,
      refreshTokenExpiresIn: 3600,
      refreshTokenReuseInterval: 0,
      resources: [{
        identifier: mcpResource,
        accessTokenTtl: 300,
        allowedScopes: ['openid', 'profile', 'email', 'offline_access', 'mcp:tools'],
      }],
      allowDynamicClientRegistration: true,
      allowUnauthenticatedClientRegistration: true,
      clientRegistrationDefaultApplicationType: 'infer',
      clientRegistrationDefaultScopes: ['openid', 'profile', 'email', 'offline_access', 'mcp:tools'],
    }),
    cimd({
      fetchClientMetadataResource,
      metadataProfile: 'mcp-2026-07-28',
    }),
  ],
});
