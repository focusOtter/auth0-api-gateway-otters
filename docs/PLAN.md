# Otter Ops plan

Otter Ops is a public demo for "Secure an AWS API Gateway API with an Auth0 JWT
authorizer." It backs a blog post and live demos, so the repo, the hosted app and
the customer-zero guide all have to stay correct and easy to follow.

## Goals

- Show API Gateway rejecting bad requests (401 without a token, 403 without the
  `feed:otters` scope) before Lambda runs, using an Auth0 access token.
- Compare the two API Gateway flavors side by side: an **HTTP API** and a
  **REST API**, both with native JWT authorizers and the same Lambda handlers.
- Keep a customer-zero path anyone can follow from a clean Auth0 tenant:
  [getting-started.md](getting-started.md).
- Host the Next.js app on AWS Amplify (https://otter-ops.amplify.app) so the whole demo runs on AWS.

## Scope

In scope: the Next.js web app, both CDK API stacks, the local API stand-in,
tests and CI, architecture artwork, README and the getting-started guide.

Out of scope: Amplify backends (the app uses `aws amplifygen3` for hosting only), Cognito, Lambda authorizers, persistence of
feeding history, and the blog post itself (it links here).

## Parts and interfaces

| Part | Lives in | Talks to |
| --- | --- | --- |
| Web app (Next.js 16, Auth0 v4 SDK) | `web/` | Auth0 Universal Login; calls the selected API URL directly from the browser with `Authorization: Bearer <access token>` |
| HTTP API stack (`OttersApiStack`) | `infra/lib/otters-api-stack.ts` | JWT authorizer (issuer `https://AUTH0_DOMAIN/`, audience `AUTH0_AUDIENCE`), managed CORS, Lambda handlers |
| REST API stack (`OttersRestApi`) | `infra/lib/otters-rest-api-stack.ts` | REST JWT authorizer, `/prod` stage, CORS from Lambda and gateway responses, same handlers via `infra/lambda/rest.ts` |
| Lambda handlers | `infra/lambda/` | Read the caller `sub` from either claim shape |
| Hosting (AWS Amplify) | `web/amplify.jsonc` | `aws amplifygen3 deploy -e production --filter web` uploads and builds `web`; env vars supply Auth0 config and both API URLs |
| Auth0 tenant | Auth0 dashboard | API `https://otters.api` with `feed:otters`, RBAC on; Regular Web App with the Amplify and localhost URLs |

Contract between web and APIs: `GET /otters/facts` (public), `GET /otters`
(valid JWT), `POST /otters/{id}/snacks` with `{"snack": "..."}` (JWT plus
`feed:otters`). The web app reads `NEXT_PUBLIC_HTTP_API_URL` and
`NEXT_PUBLIC_REST_API_URL`, or a single `NEXT_PUBLIC_API_URL`. Each API's
`ALLOWED_ORIGINS` must list the hosted origin first.

## Milestones

1. Done: HTTP API demo with Auth0 JWT authorizer, local stand-in, tests, CI.
2. Done: REST API variant with the native REST JWT authorizer.
3. Done: customer-zero getting-started guide.
4. Repo polish: social preview, topics, this plan, issues for every task.
5. Both gateways deployed and switchable in the UI.
6. Hosting moved from Vercel to AWS Amplify; docs and live links updated.
7. Recorded walkthrough of the hosted app; blog links point at the Amplify URL.

Work is tracked in [GitHub issues](https://github.com/focusOtter/auth0-api-gateway-otters/issues).

## Assets

Architecture and social artwork live in `docs/` (sources and attribution in
[ATTRIBUTION.md](ATTRIBUTION.md)). Google Drive asset folder: not set up yet;
add the link here when one exists.
