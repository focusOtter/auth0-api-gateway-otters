# Otter Ops

**Little paws. Proper permissions.** A fullstack example for **“Secure an AWS
API Gateway HTTP API with an Auth0 JWT authorizer.”** Meet the raft, deliver a
snack, and watch API Gateway enforce the security boundary before Lambda runs.

**Live demo:** [otter-ops.amplify.app](https://otter-ops.amplify.app) — Next.js on [AWS Amplify](https://aws.amazon.com/amplify/hosting/), with a switch that sends the same calls to the HTTP API or the REST API stack in us-east-1, using the Auth0 demo tenant.

**Start here:** [Getting started guide](docs/getting-started.md) for the customer-zero QA path, Auth0 setup, local run, and sign-off checks. Project goals and milestones live in [docs/PLAN.md](docs/PLAN.md); work is tracked in [GitHub issues](https://github.com/focusOtter/auth0-api-gateway-otters/issues).

Topics: `Auth0` · `AWS API Gateway HTTP API` · `JWT authorizer` · `AWS CDK` ·
`Lambda` · `Next.js` · `CORS` · `TypeScript`

![Otter Ops — Little paws. Proper permissions. Auth0 + AWS API Gateway + CDK.](docs/og.png)

## Architecture

![Browser signs in with Auth0 and calls API Gateway directly. Public facts bypass JWT authorization; roster requires JWT; feeding also requires feed:otters. Rejected calls stop before Lambda.](docs/architecture.png)

[Full-size HTML](docs/architecture.html) · [Vector SVG](docs/architecture.svg)
· [Artwork sources and attribution](docs/ATTRIBUTION.md)

## How it works

1. Next.js uses Auth0's v4 SDK. `/auth/login` starts Universal Login;
   `/auth/callback` establishes the encrypted session. Next 16's `proxy.ts`
   handles the SDK endpoints and session lifecycle.
2. `Auth0Client.authorizationParameters` requests audience **`https://otters.api`**
   and scopes **`openid profile email feed:otters`**. The audience is an API
   identifier, not necessarily a URL you can visit.
3. In the browser, `getAccessToken()` from `@auth0/nextjs-auth0` retrieves the
   session's access token via the SDK's same-origin endpoint. The browser calls
   API Gateway **directly**, with `Authorization: Bearer <access-token>`.
   There is no Next.js proxy for the otter routes. Do not send an ID token.
4. API Gateway's CORS configuration permits the configured web origins,
   GET/POST/OPTIONS, and `authorization` / `content-type`. Cross-origin Bearer
   requests trigger a browser OPTIONS preflight, which does not require a JWT.
5. The JWT authorizer checks the Auth0 signature against its JWKS, issuer,
   audience and token validity. The feeding route also requires `feed:otters`.
   Accepted requests reach Node 22 Lambda handlers, which read the caller from
   `event.requestContext.authorizer.jwt.claims.sub`.

| Route | Authorization | Result |
| --- | --- | --- |
| `GET /otters/facts` | Public — no authorizer | Fun otter facts |
| `GET /otters` | Valid JWT | Roster and caller subject |
| `POST /otters/{id}/snacks` | Valid JWT + `feed:otters` | Snack response and caller subject |

Feeding accepts JSON such as `{"snack":"clam"}`. It returns 400 for invalid or
empty bodies and 404 for unknown otters. This playful, stateless example does
not persist feeding history.

**Why both CORS and JWT authorization?** CORS tells a *browser* whether a web
origin may make/read a cross-origin request. It does not authenticate callers:
curl and other nonbrowser clients are not restricted by CORS. The JWT authorizer
verifies identity and route scopes independently. A permitted origin without a
token still gets **401**; a valid token without the feeding scope gets **403**
on POST. Both rejections happen before Lambda. The UI's “Call without token”
button demonstrates the first case.

## Prerequisites

- Node **22 LTS** and npm (`nvm use` reads `.nvmrc`).
- An Auth0 tenant for local sign-in and JWTs.
- For deployment: AWS CLI credentials, an AWS account/region, and permission
  to bootstrap/deploy a CDK stack. AWS resources may incur charges.
- Optional: AWS Amplify for hosting the Next.js app, deployed with the `aws amplifygen3` CLI (frontend only, no Amplify backend).

## Auth0 setup

1. In **Applications → APIs → Create API**, create **Otter Ops** with identifier
   **`https://otters.api`** and signing algorithm **RS256**. In **Permissions**,
   add **`feed:otters`** (description: “Feed an otter a snack”). Use that exact
   identifier as `AUTH0_AUDIENCE` in the web app and infra.
2. For the `https://otters.api` API, open **Settings → RBAC Settings**, enable
   both **Enable RBAC** and **Add Permissions in the Access Token**, and save.
   Under **User Management → Users → your user → Permissions**, assign
   **`feed:otters`**. With RBAC enabled, only users assigned that permission
   receive the requested feeding scope. Without RBAC, any user who requests
   the scope gets it; requesting a scope is not a per-user permission grant.
3. In **Applications → Applications**, create a **Regular Web Application**.
   Record its domain (hostname only), client ID and client secret. This is a
   confidential Next.js application, not an SPA application type; secrets stay
   on the Next.js server and never use a `NEXT_PUBLIC_` prefix.
4. Open the application's **URLs** tab and configure and save these URLs:

   | Setting | Local value |
   | --- | --- |
   | Allowed Callback URLs | `http://localhost:3000/auth/callback` |
   | Allowed Logout URLs | `http://localhost:3000` |
   | Allowed Web Origins | `http://localhost:3000` |

5. Under **Applications → APIs → Otter Ops → Settings → Access Policy for
   Applications**, choose **Per-app authorization** (new APIs default to
   **All apps allowed**) and save. Then open your application's **API Access**
   tab, select **Otter Ops** (`https://otters.api`) under **User-delegated
   Access**, click **Grant Access**, select **`feed:otters`**, and save. Open
   **Connections** and keep only the connections your test users need enabled
   (new Auth0 applications enable all tenant connections by default). The
   permission must appear in the access token's **`scope`** (or `scp`) claim; a
   `permissions` array alone is not what this route checks. Sign out/in after
   changing grants. Keep consent policies appropriate for your tenant rather
   than disabling consent globally for this demo.

## Run locally — no AWS required

```sh
nvm use
npm ci
cp web/.env.example web/.env.local
cp infra/.env.example infra/.env.local
openssl rand -hex 32  # use the result as AUTH0_SECRET; never commit it
```

Edit `web/.env.local`, replacing the placeholders with your application's values:

```dotenv
AUTH0_DOMAIN=your-tenant.us.auth0.com
AUTH0_CLIENT_ID=your-client-id
AUTH0_CLIENT_SECRET=your-client-secret
AUTH0_SECRET=your-random-64-character-hex-secret
APP_BASE_URL=http://localhost:3000
AUTH0_AUDIENCE=https://otters.api
AUTH0_SCOPE=openid profile email feed:otters
NEXT_PUBLIC_API_URL=http://localhost:4000
```

Edit `infra/.env.local` — the API needs **no client secret**:

```dotenv
AUTH0_DOMAIN=your-tenant.us.auth0.com
AUTH0_AUDIENCE=https://otters.api
ALLOWED_ORIGINS=http://localhost:3000
```

```sh
npm run dev
```

Open **http://localhost:3000**. Load public facts while logged out, try the
tokenless call, then sign in to load the raft and feed an otter. Requests and
responses appear in the UI panel; access tokens are never displayed.

`npm run dev` runs web on :3000 and the API stand-in on :4000; Ctrl+C stops both.
`npm run dev:api` runs only the API. `npm run dev -w web` runs only Next.js.

The **local teaching stand-in is not AWS API Gateway**. It binds to loopback,
fetches Auth0's JWKS, verifies RS256 signatures, issuer, audience and token times,
requires `feed:otters` for POST, and calls the **same Lambda handlers**. It mirrors
this example's CORS and 401/403 boundary, not AWS's quotas, logging, deployment
stages, or precise key-cache behavior. It requires `exp` and `iat` claims. Tests
use local signing keys so the suite needs no Auth0 or AWS credentials.

Quick checks with both servers running:

```sh
curl -i -H 'Origin: http://localhost:3000' http://localhost:4000/otters/facts
curl -i http://localhost:4000/otters   # 401 {"message":"Unauthorized"}
curl -i -X OPTIONS http://localhost:4000/otters/miso/snacks \
  -H 'Origin: http://localhost:3000' \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: authorization,content-type'
```

## Choose HTTP API or REST API

The demo deploys **both** gateways in front of the same Lambda handlers, and the
web app has a **Compare gateways** switch, so you can send the identical facts,
roster and snack calls through either one and compare the results.

| | HTTP API | REST API |
| --- | --- | --- |
| Best for | Streamlined, lower-cost APIs with less setup | REST features: usage plans/API keys, request validation, private endpoints |
| JWT authorizer | Built in since launch | Native JWT authorizer, new in November 2026 |
| CORS | Managed by the gateway | Lambda proxy responses add the headers; gateway responses add them for 401/403 |
| Claims in Lambda | `requestContext.authorizer.jwt.claims` | `requestContext.authorizer.claims` |
| URL | `https://{id}.execute-api.{region}.amazonaws.com` | Adds the stage: `.../prod` |

Neither variant uses a Lambda authorizer or a Cognito user pool.

Both variants use the same facts, roster and snack handlers. The shared caller
helper accepts both claim shapes.
As of November 2026, our live REST service did not forward claims to the Lambda
proxy event. For protected REST handlers only, the adapter falls back to decoding
`sub` from the gateway-validated Bearer token when the documented claims are absent.
It does not verify the token again: API Gateway has already validated its signature,
issuer, audience, expiry and required scope before invoking these methods.
The unchanged local emulator mimics the common routes, JWT/scope checks and
CORS behavior of both variants, not every gateway-specific feature (REST's
60-second JWT clock-skew allowance, for example).

After [bootstrapping CDK](#deploy-to-aws-and-amplify-hosting), `npm run deploy`
deploys both stacks. To deploy only one, pass `apiType`:

```sh
export AUTH0_DOMAIN=your-tenant.us.auth0.com
export AUTH0_AUDIENCE=https://otters.api
export ALLOWED_ORIGINS=https://your-app.amplify.app,http://localhost:3000

npm run deploy                                             # OttersApiStack + OttersRestApi
npm run deploy -w infra -- -c apiType=http OttersApiStack  # HTTP API only
npm run deploy -w infra -- -c apiType=rest OttersRestApi   # REST API only
```

Set `NEXT_PUBLIC_HTTP_API_URL` to `OttersApiStack.ApiUrl` and
`NEXT_PUBLIC_REST_API_URL` to `OttersRestApi.ApiUrl` (it includes the `/prod`
stage; keep it). With only one URL set, the switch is hidden. A single
`NEXT_PUBLIC_API_URL` still works when neither is set, for example for the local
stand-in. Rebuild the web app after changing these values. Destroy unused stacks
explicitly to avoid charges.

### REST authorizer configuration

The latest npm `aws-cdk-lib` checked, **2.277.0**, has neither a REST JWT L2 nor
the new `JwtConfiguration` L1 field. The stack uses `CfnAuthorizer` with a
documented CloudFormation property override, plus `CfnMethod` authorization:

```ts
const authorizer = new CfnAuthorizer(this, 'Auth0', {
  restApiId: api.restApiId,
  name: 'Auth0',
  type: 'JWT',
  identitySource: 'method.request.header.Authorization',
});
authorizer.addPropertyOverride('JwtConfiguration', {
  DefaultAlgorithms: ['RS256'],
  Issuers: [{ Issuer: `https://${domain}/`, Audiences: [audience] }],
});
const method = snacks.addMethod('POST', snacksIntegration);
const cfnMethod = method.node.defaultChild as CfnMethod;
cfnMethod.authorizationType = 'JWT';
cfnMethod.authorizerId = authorizer.ref;
cfnMethod.authorizationScopes = ['feed:otters'];
```

CDK's bundled CloudFormation validator also predates the new field, so REST
synth emits `JwtConfiguration: Additional properties are not allowed` as a
warning even though the current AWS documentation explicitly defines it.
No validation checks are disabled. To synthesize both variants, or one, from the root:

```sh
npm run synth -w infra
npm run synth -w infra -- -c apiType=rest
```

Facts use `AuthorizationType: NONE`; roster uses JWT without method scopes.
API Gateway accepts any one of a method's configured scopes in `scope` or `scp`.
An invalid token yields 401; a valid token without the feeding scope yields 403.
REST also requires publicly reachable OIDC discovery and JWKS endpoints.

Unlike HTTP API's managed CORS, REST Lambda proxy integrations must return CORS
headers themselves. A thin REST adapter calls the same handlers and adds headers
only for configured origins. Unauthenticated OPTIONS methods use the adapter to
return 204, GET/POST/OPTIONS, `authorization,content-type` and a 3600-second max age;
disallowed origins receive no allow-origin header from the adapter.
Gateway responses for `UNAUTHORIZED` (401), `ACCESS_DENIED` (403), `DEFAULT_4XX`
and `DEFAULT_5XX` also include CORS headers, so the browser can display the
401/403 demo even when requests are rejected before Lambda runs. These static
responses use `Access-Control-Allow-Origin: *` if `ALLOWED_ORIGINS` contains `*`;
otherwise they use the **first configured origin**. They also return
`Access-Control-Allow-Headers: authorization,content-type` and `Vary: Origin`.
**One origin per stage is recommended for REST**: with several configured
origins, only the first can read gateway-generated errors in the browser.
Use that origin for the demo; Lambda responses and preflight still honor the
full configured list. Prefer an explicit origin rather than `*` in production.

![REST API architecture](docs/architecture-rest.png)

[REST diagram HTML](docs/architecture-rest.html) · [REST diagram SVG](docs/architecture-rest.svg)

Research sources:
- [AWS announcement (November 17, 2026)](https://aws.amazon.com/about-aws/whats-new/2026/11/amazon-api-gateway-rest-jwt-authorizers/)
- [Create a REST JWT authorizer (includes CloudFormation example)](https://docs.aws.amazon.com/apigateway/latest/developerguide/rest-api-jwt-authorizer-create.html)
- [CloudFormation Authorizer](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-apigateway-authorizer.html) and [JwtConfiguration](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-properties-apigateway-authorizer-jwtconfiguration.html)
- [Per-method scopes](https://docs.aws.amazon.com/apigateway/latest/developerguide/rest-api-jwt-authorizer-methods.html) and [REST claims event shape](https://docs.aws.amazon.com/apigateway/latest/developerguide/rest-api-jwt-authorizer-claims.html)
- [REST CORS and proxy integration responsibilities](https://docs.aws.amazon.com/apigateway/latest/developerguide/how-to-cors.html)
- [CDK changelog](https://github.com/aws/aws-cdk/blob/main/CHANGELOG.v2.md) and [npm package](https://www.npmjs.com/package/aws-cdk-lib/v/2.277.0)

## The CDK security boundary

Key pieces from [`OttersApiStack`](infra/lib/otters-api-stack.ts), with route
integrations abbreviated:

```ts
const api = new HttpApi(this, 'OttersApi', {
  corsPreflight: {
    allowOrigins: origins, // ALLOWED_ORIGINS split on commas
    allowMethods: [CorsHttpMethod.GET, CorsHttpMethod.POST, CorsHttpMethod.OPTIONS],
    allowHeaders: ['authorization', 'content-type'],
    maxAge: Duration.hours(1),
  },
});
const authorizer = new HttpJwtAuthorizer('Auth0', `https://${domain}/`, {
  jwtAudience: [audience],
});
api.addRoutes({
  path: '/otters/facts', methods: [HttpMethod.GET],
  integration: factsIntegration, // deliberately no authorizer
});
api.addRoutes({
  path: '/otters', methods: [HttpMethod.GET],
  integration: rosterIntegration, authorizer,
});
api.addRoutes({
  path: '/otters/{id}/snacks', methods: [HttpMethod.POST],
  integration: snacksIntegration, authorizer,
  authorizationScopes: ['feed:otters'],
});
```

`AUTH0_DOMAIN` is a hostname without `https://` or a trailing slash. The stack
constructs the issuer with both. Config comes from environment variables or CDK
context (`-c AUTH0_DOMAIN=... -c AUTH0_AUDIENCE=...`); environment takes precedence.
Missing domain/audience stops synth clearly. `ALLOWED_ORIGINS` defaults to
`http://localhost:3000`. Use exact origins, including scheme and port but no path
or trailing slash; comma-separate multiple origins.

## Deploy to AWS and Amplify Hosting

From the repository root, with AWS credentials already configured:

```sh
export AWS_REGION=us-east-1
export AUTH0_DOMAIN=your-tenant.us.auth0.com
export AUTH0_AUDIENCE=https://otters.api
export ALLOWED_ORIGINS=http://localhost:3000

# Once per target AWS account/region:
(cd infra && npx cdk bootstrap "aws://$(aws sts get-caller-identity --query Account --output text)/$AWS_REGION")
npm run synth
npm run deploy
```

CDK prints **`OttersApiStack.ApiUrl`** and **`OttersRestApi.ApiUrl`**. For local
development against AWS, put them in `web/.env.local` as
`NEXT_PUBLIC_HTTP_API_URL` and `NEXT_PUBLIC_REST_API_URL` (no route suffix),
then restart the web app. CDK commands do **not** automatically load
`infra/.env.local`; export variables as above or pass CDK context. The
`.env.local` loader belongs to local dev only.

To host the web app on [AWS Amplify](https://docs.aws.amazon.com/amplify/), use the
`aws amplifygen3` commands in the AWS CLI. They upload the source and build it in
Amplify, so no GitHub connection is needed. Only the frontend is hosted; the app
has no Amplify backend.

1. Create the app once from the repository root. This writes
   [`web/amplify.jsonc`](web/amplify.jsonc) (already committed here), which
   builds `web` with the Amplify Next.js adapter:

   ```sh
   aws amplifygen3 create --name otter-ops --filter web
   ```

2. Set every variable from `web/.env.example` on the production environment.
   Use a separate production `AUTH0_SECRET`, and store secrets with `--secret`
   so the value is read from stdin:

   ```sh
   cd web
   aws amplifygen3 var set AUTH0_DOMAIN your-tenant.us.auth0.com -e production
   aws amplifygen3 var set AUTH0_CLIENT_ID your-client-id -e production
   aws amplifygen3 var set AUTH0_AUDIENCE https://otters.api -e production
   aws amplifygen3 var set NEXT_PUBLIC_HTTP_API_URL https://your-http-api-id.execute-api.us-east-1.amazonaws.com -e production
   aws amplifygen3 var set NEXT_PUBLIC_REST_API_URL https://your-rest-api-id.execute-api.us-east-1.amazonaws.com/prod -e production
   aws amplifygen3 var set AUTH0_CLIENT_SECRET --secret -e production < client-secret.txt
   openssl rand -hex 32 | aws amplifygen3 var set AUTH0_SECRET --secret -e production
   cd ..
   ```

3. Deploy from the repository root. The output prints the app URL, for example
   `https://otter-ops.amplify.app`:

   ```sh
   aws amplifygen3 deploy -e production --filter web
   ```

4. Set `APP_BASE_URL` to that URL with `aws amplifygen3 var set`, then add
   `<url>/auth/callback` to the Auth0 callbacks and `<url>` to the logout URLs
   and web origins. Keep local entries if you still use local development.
5. Redeploy the APIs with the Amplify origin **first** (REST gateway error
   responses use the first origin):

   ```sh
   export ALLOWED_ORIGINS=https://your-app.amplify.app,http://localhost:3000
   npm run deploy
   ```

6. Run `aws amplifygen3 deploy -e production --filter web` again so the build
   picks up `APP_BASE_URL`. Run it after every change you want live, since
   pushes to `main` do not deploy on their own. No API client secret is ever
   sent to AWS Lambda.

Clean up the demo when finished: `(cd infra && npx cdk destroy --all)` and `aws amplifygen3 app delete`, with the same
Auth0 configuration exported. Destroying this stack does not remove the shared
CDK bootstrap stack; review its resources separately.

## MCP server

The app also exposes a stateless Model Context Protocol server at **`/api/mcp`**.
It uses Streamable HTTP, requires no Auth0 token, and is excluded from the Auth0
proxy middleware so MCP clients can connect directly. It currently exposes the
public facts surface as the `list_otter_facts` and `random_otter_fact` tools,
plus an `otter://facts` resource; it does not bypass the protected roster or
feeding API boundary.

For a client that accepts Streamable HTTP servers, use the deployed URL:

```json
{
  "otter-ops": {
    "url": "https://otter-ops.amplify.app/api/mcp"
  }
}
```

For local development, use `http://localhost:3000/api/mcp`. Stdio-only clients
can connect through `npx -y mcp-remote <url>`.

## Tests and checks

```sh
npm run lint           # infra TypeScript + web ESLint
npm test               # handler, CDK Template, and local JWT/CORS tests
npm run build          # infra typecheck + Next.js production build
AUTH0_DOMAIN=example.auth0.com AUTH0_AUDIENCE=https://otters.api npm run synth
```

Handler tests cover public facts, caller claims, snack validation and unknown
otters. CDK assertions cover issuer/audience, CORS, public/protected routes and
POST scope. Emulator tests cover signed tokens, invalid issuer/audience/time/
signature, missing scopes, public access and allowed/disallowed preflights.
CI runs install, lint, tests, synth with dummy Auth0 config, and `next build`.

## Project structure

```text
docs/                       Plan, getting started, architecture HTML/SVG/PNG, OG artwork
infra/
  bin/app.ts                CDK entry point (both stacks; -c apiType picks one)
  lib/otters-api-stack.ts    HTTP API, JWT authorizer, CORS and Lambda wiring
  lib/otters-rest-api-stack.ts REST API, JWT authorizer, gateway CORS responses
  lambda/                   Shared facts, roster and snack handlers + data
  local/                    Local Node HTTP/JWKS stand-in
  test/                     Vitest handler, stack and HTTP tests
web/
  app/                      App Router UI, CSS, MCP route and inline SVG river marks
  lib/auth0.ts              Auth0Client audience/scope configuration
  lib/api-targets.ts        HTTP API / REST API switch configuration
  proxy.ts                  Auth0 v4 session/auth endpoints for Next 16
.github/workflows/ci.yml     Workspace checks
```

## Troubleshooting

| Symptom | Check |
| --- | --- |
| CORS / “Failed to fetch” | Compare the browser's exact `Origin` with `ALLOWED_ORIGINS`, then redeploy the API. Ensure unauthenticated OPTIONS allows `authorization,content-type`. Inspect preflight in DevTools; CORS can hide an underlying API error. |
| 401 despite signing in | Use an **access token**, not ID token. Its `aud` must match `AUTH0_AUDIENCE` and `iss` must match `https://AUTH0_DOMAIN/`. Check expiration, clock, tenant/custom domain consistency and JWKS reachability. Sign out/in after audience changes. |
| 403 when feeding | Check that the API has **Enable RBAC** and **Add Permissions in the Access Token** enabled and that the user has the `feed:otters` permission under **User → Permissions**. Token `scope` must contain exactly `feed:otters`; request it in `AUTH0_SCOPE`. A `permissions` array alone is insufficient. Obtain a fresh token after grant changes. |
| Callback/logout rejected | Save exact app URLs in Auth0, including callback path and local port. Set `APP_BASE_URL` to the Amplify URL. |
| Amplify app signs in but the server errors | Check `aws amplifygen3 var list -e production` in `web/`, then deploy again. |
| Local API exits immediately | Create `infra/.env.local` with domain/audience; omit `https://` from the domain. Check :4000 is free. |
| Web calls an old API URL | Restart `next dev`, or run `aws amplifygen3 deploy` again after changing `NEXT_PUBLIC_HTTP_API_URL`, `NEXT_PUBLIC_REST_API_URL` or `NEXT_PUBLIC_API_URL`. |
| CDK cannot synthesize | Export domain/audience or pass context; CDK does not read the dev env file. Check Node 22 and dependencies. |

## License and artwork

Code and original river illustrations: [MIT](LICENSE). AWS/Auth0 marks retain
their respective ownership; see [attribution](docs/ATTRIBUTION.md).
The self-contained diagram uses the app's palette and system-font stacks;
[artwork rebuild notes](docs/style-guide.md) include the skill exporters.
