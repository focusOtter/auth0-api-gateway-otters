import type { NextConfig } from 'next';

process.env.MCP_OAUTH_SECRET ??= process.env.BETTER_AUTH_SECRET ?? 'build-time-only-secret-build-time-only-secret-build-time-only-secret';

const nextConfig: NextConfig = {
  env: {
    AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL ?? '',
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '',
  },
};

export default nextConfig;
