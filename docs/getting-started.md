# Getting started with Otter Ops

This is the customer-zero path for Otter Ops. Follow it in order and you will prove the important part of the demo: API Gateway rejects unauthorized requests before Lambda runs, then lets the right signed-in user feed an otter.

You have two ways to start:

- **Use the hosted demo** when you only need to validate the user experience.
- **Run it locally** when you want to test the setup the way a customer would.

Do not write real passwords, client secrets, or access tokens in issues, pull requests, screenshots, or notes. Use the credential store your team already approved.

## What success looks like

| Check | Expected result |
| --- | --- |
| `GET /otters/facts` while signed out | **200** with otter facts |
| Protected roster call without a token | **401** with `{"message":"Unauthorized"}` |
| `GET /otters` with any valid sign-in | **200** with the roster and caller subject |
| `POST /otters/{id}/snacks` with a user who has `feed:otters` | **200** with the snack message and caller subject |
| Feeding with a valid user who does not have `feed:otters` | **403** |
| Sign out | Returns to the signed-out app |

The roster and feeding checks are different. A valid access token is enough for the roster. Feeding also requires the `feed:otters` permission in the token's `scope` or `scp` claim.

## Part 1: Validate the hosted demo

Use this path for a quick QA pass. Use a private browser window if you want a clean session.

1. Open <https://otter-ops.amplify.app>. The app is hosted on AWS Amplify. Above the cards, **Compare gateways** chooses whether calls go to the **HTTP API** or the **REST API**. Run the steps below once with each.
2. Select **Explore the field station** or scroll to **The Field Station**. Select **Discover otter facts**. Confirm that facts render and the **Request Log** shows **200**. This endpoint is public.
3. Select **Call without token**. Confirm that the request log shows **401** and `{"message":"Unauthorized"}`. API Gateway rejects this request before Lambda runs.
4. Select **Ranger sign in**. If Auth0 offers both the email form and **Continue with Google**, use the connection your team designated for the test account. For a database user, enter the email, select **Continue**, then enter the password. Complete consent if Auth0 asks for it.
5. Select **Load the raft**. Confirm that the roster renders and the **Request Log** shows **200**. Scroll inside the request-log response to see the `caller` JSON field below the `otters` array.
6. On Miso's card, select **Feed a snack · crab**. Confirm that the request log shows **200** and a message that Miso accepted the snack.
7. If your test tenant has a second user without the feeding permission, select **Sign out**, select **Ranger sign in** again, and sign in with that account. Loading the raft should still return **200**. Feeding should return **403**.
8. Sign out. Confirm that **Ranger sign in** reappears and **Sign in to meet the raft** replaces **Load the raft**. The signed-out badge reads **Visitor mode**.

If feeding succeeds for a user who should not have the permission, stop there. The usual causes are RBAC being disabled, the permission being assigned to the wrong user, or the application being allowed to request a scope the user was never granted.

## Part 2: Configure Auth0 from scratch

Use the exact names below. Small differences are enough to make the demo fail. The audience is the easiest one to get wrong.

### 1. Register the API

1. In the Auth0 Dashboard, go to **Applications → APIs → Create API**.
2. Set **Name** to `Otter Ops`.
3. Set **Identifier** to exactly `https://otters.api`.
4. Keep **JSON Web Token (JWT) Signing Algorithm** as `RS256`.
5. Create the API.

The identifier is the audience the app requests. It does not need to resolve in a browser, and Auth0 does not call that URL. Auth0 does not let you change the identifier later.

Official reference: [Register APIs](https://auth0.com/docs/get-started/auth0-overview/set-up-apis).

### 2. Add the feeding permission

1. Open the **Otter Ops** API.
2. Go to **Permissions**.
3. Add permission `feed:otters` with description `Feed an otter a snack`.

### 3. Require per-user authorization

1. Open the API's **Settings** tab.
2. In **RBAC Settings**, enable **Enable RBAC**.
3. Enable **Add Permissions in the Access Token**.
4. Save.

With RBAC enabled, the access token's `scope` claim contains the intersection of the permissions the application requested and the permissions assigned to the user. Without RBAC, a user can receive a requested API permission without being assigned that permission.

Official reference: [Enable Role-Based Access Control for APIs](https://auth0.com/docs/get-started/apis/enable-role-based-access-control-for-apis).

### 4. Assign the permission to a test user

1. Go to **User Management → Users**.
2. Open the test user who should be able to feed otters.
3. Open **Permissions**.
4. Select the **Otter Ops** API.
5. Assign `feed:otters`.

Create or choose a second user without this permission if you want to verify the **403** path. Do not document that person's password in the repo.

### 5. Register the web application

1. Go to **Applications → Applications → Create Application**.
2. Set **Name** to `Otter Ops`.
3. Choose **Regular Web Application**.
4. Create it.

This is a confidential Next.js application. It is not a single-page application. The client secret stays on the Next.js server and never uses a `NEXT_PUBLIC_` environment variable.

Official reference: [Register Regular Web Applications](https://auth0.com/docs/get-started/auth0-overview/create-applications/regular-web-apps).

### 6. Configure application URLs

Open the application's **URLs** tab. For local development, configure:

| Setting | Local value |
| --- | --- |
| Allowed Callback URLs | `http://localhost:3000/auth/callback` |
| Allowed Logout URLs | `http://localhost:3000` |
| Allowed Web Origins | `http://localhost:3000` |

For a hosted deployment, add the same shapes with the production origin:

| Setting | Hosted value |
| --- | --- |
| Allowed Callback URLs | `https://<your-app>.amplify.app/auth/callback` |
| Allowed Logout URLs | `https://<your-app>.amplify.app` |
| Allowed Web Origins | `https://<your-app>.amplify.app` |

Save the changes. Auth0 says application changes can take a short time to take effect, so retry once after a brief wait before debugging a brand-new configuration.

### 7. Let the application request the API permission

1. Open **Applications → APIs → Otter Ops → Settings**.
2. Under **Access Policy for Applications**, set **User-delegated access** to **Per-app authorization** and save. New APIs default to **All apps allowed**.
3. Open your application's **API Access** tab.
4. Under **User-delegated Access**, select **Otter Ops** (`https://otters.api`).
5. Choose **Grant Access**.
6. Select `feed:otters`.
7. Save.

This application grant and the user permission do different jobs. The grant sets the maximum permissions the application can request. The user assignment decides whether a particular user receives it. You need both for the feeding route.

Official reference: [API Access Policies for Applications](https://auth0.com/docs/get-started/apis/api-access-policies-for-applications).

### 8. Review the enabled connections

Open the application's **Connections** tab and enable only the connections your testers should use.

Review this even if you did not change any connection settings. Auth0 documentation warns that new applications can inherit every configured tenant connection when the tenant's application-connection setting is enabled. That can make sign-in succeed through a connection you did not intend to expose.

Official references: [Update Application Connections](https://auth0.com/docs/get-started/applications/update-application-connections) and [Tenant Settings](https://auth0.com/docs/get-started/tenant-settings).

### 9. Collect the application configuration

From the application, copy:

- Auth0 domain, as a hostname only. Example: `your-tenant.us.auth0.com`.
- Client ID.
- Client secret.

Generate a separate `AUTH0_SECRET` for each deployed environment:

```bash
openssl rand -hex 32
```

Never reuse the client secret as `AUTH0_SECRET`. They protect different things.

## Part 3: Run locally

### Prerequisites

- Node **22 LTS**. Run `nvm use` from the repository root.
- npm.
- The Auth0 configuration from Part 2.

### Install and configure

```bash
git clone https://github.com/focusOtter/auth0-api-gateway-otters.git
cd auth0-api-gateway-otters
nvm use
npm ci
cp web/.env.example web/.env.local
cp infra/.env.example infra/.env.local
openssl rand -hex 32
```

Edit `web/.env.local` so it matches this block. Use the generated value as `AUTH0_SECRET`, and note that the two AWS API URLs are replaced by a single `NEXT_PUBLIC_API_URL=http://localhost:4000`:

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

Edit `infra/.env.local`:

```dotenv
AUTH0_DOMAIN=your-tenant.us.auth0.com
AUTH0_AUDIENCE=https://otters.api
ALLOWED_ORIGINS=http://localhost:3000
```

`AUTH0_DOMAIN` is only the hostname. Do not include `https://` or a trailing slash. The API does not need the web application's client secret.

### Start the app

```bash
npm run dev
```

Open <http://localhost:3000> and repeat the acceptance checks from Part 1.

The local command starts Next.js on port 3000 and a local API stand-in on port 4000. The stand-in verifies real Auth0 JWTs and calls the same Lambda handler code, but it is not AWS API Gateway. Use the deployed API when you need gateway-specific behavior such as stages, logging, quotas, or exact authorizer edge cases.

## Part 4: Deploy when local QA passes

The README has the full deployment reference. The short path is:

1. Export `AWS_REGION`, `AUTH0_DOMAIN`, `AUTH0_AUDIENCE`, and `ALLOWED_ORIGINS`.
2. Bootstrap CDK once in the target AWS account and region.
3. Run `npm run synth` and `npm run deploy`. This deploys the HTTP API and the REST API.
4. Create the Amplify app with `aws amplifygen3 create --name otter-ops --filter web`.
5. Set the two `ApiUrl` outputs as `NEXT_PUBLIC_HTTP_API_URL` and `NEXT_PUBLIC_REST_API_URL` with `aws amplifygen3 var set`, along with the Auth0 values, then deploy with `aws amplifygen3 deploy -e production --filter web` and set `APP_BASE_URL` to the URL it prints.
6. Add the Amplify callback, logout, and web origin URLs in Auth0, put the Amplify origin first in `ALLOWED_ORIGINS`, and deploy the APIs again.
7. Run `aws amplifygen3 deploy -e production --filter web` again and repeat the hosted acceptance checks with both gateways.

See [Deploy to AWS and Amplify Hosting](../README.md#deploy-to-aws-and-amplify-hosting) for the exact commands and cleanup notes.

## Troubleshooting

| Symptom | First thing to check |
| --- | --- |
| Auth0 rejects the callback or logout | The URLs must match exactly, including scheme, port, path, and no trailing slash. |
| The tester cannot choose the expected sign-in method | Open the application's **Connections** tab and disable unintended connections. |
| The app signs in but protected routes return **401** | Confirm `AUTH0_AUDIENCE` is exactly `https://otters.api`, the domain is the hostname only, and the tester signed in after the latest change. |
| Feeding returns **403** for the feeder | Check the API RBAC toggles, the user's direct permission, the application's user-delegated grant, and `AUTH0_SCOPE`. Then sign out and back in. |
| The access token has `permissions` but feeding still returns **403** | The route checks `scope` or `scp`. A `permissions` array alone is not enough. |
| The browser shows CORS or `Failed to fetch` | Compare the exact browser origin with `ALLOWED_ORIGINS`. Redeploy the API after changing it. |
| The local API exits immediately | Create `infra/.env.local` and check that port 4000 is free. |
| Everything worked locally but not in production | `NEXT_PUBLIC_*` URLs are embedded when Next.js builds. Run `aws amplifygen3 deploy` again after changing them. |

## QA sign-off

A passing customer-zero run means you can answer yes to all of these:

- The public facts route works while signed out.
- The protected roster route returns **401** without a token.
- A signed-in user can load the roster.
- Only a user assigned `feed:otters` can feed an otter.
- A user without `feed:otters` gets **403** when feeding.
- The app does not display access tokens.
- No secret or token was pasted into the repo, an issue, or a pull request.
