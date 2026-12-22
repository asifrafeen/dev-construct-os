# Construct OS

A SELISE Blocks **Construct**-stack application — React 19 + TypeScript + Vite + Tailwind +
TanStack Query + Zustand — wired to the Blocks **v4** platform APIs.

| | |
|---|---|
| Project key | `Df7d5eb420c234ab7a77605205c020b1a` |
| App domain | `https://dfqfhj.slsblx.com` |
| API base | `https://blocksapi.slsblx.com` |

> **Why not the `blocks-construct-react` boilerplate?** Every branch of it still calls the
> v1 IAM routes (`/idp/v1/Authentication/Token`, `/idp/v1/Iam/*`). Those are gone on this
> project — `/idp/v1/…` returns `Not_Found: Application_Not_Found`, while `/iam/v4/…`
> answers. This app is built on the same stack against the v4 contracts.

## Getting started

```bash
npm install
```

### 1. Create the OIDC client

The sign-in page offers three ways in — an in-app email/password form, the Google and
Microsoft buttons, and **Continue with SELISE Blocks** (the Blocks-hosted login page).
Only that last one needs an OIDC client id; if you set `VITE_BLOCKS_HOSTED_LOGIN=false`
you can skip this whole step. Creating a client is an admin operation, so it needs your
Blocks account credentials in a **separate, git-ignored** file:

```bash
# .env.blocks  — write this yourself; never commit it
BLOCKS_API_URL=https://api.seliseblocks.com
BLOCKS_USERNAME=<your Blocks login email>
BLOCKS_PASSWORD=<your password>
```

```bash
npm run blocks:preflight        # confirms the account and lists projects + domains
npm run blocks:configure-oidc   # ensures a blocks-oidc provider, prints the clientId
```

Paste the printed value into `.env`:

```bash
VITE_BLOCKS_OIDC_CLIENT_ID=<clientId>
```

The impersonated project token these scripts mint never leaves the shell. Nothing secret
belongs in a `VITE_`-prefixed variable — those ship in the browser bundle.

### 2. Local HTTPS

Blocks stores the SSO session in a `Secure`, domain-scoped cookie. `http://localhost` never
receives it, so local dev has to serve the **real project domain** over HTTPS:

```bash
npm run cert    # writes .cert/dev-{key,cert}.pem for dfqfhj.slsblx.com
```

Then, as Administrator:

```
# C:\Windows\System32\drivers\etc\hosts
127.0.0.1  dfqfhj.slsblx.com

# optional — removes the browser warning
certutil -addstore -f Root .cert\dev-cert.pem
```

```bash
npm run dev     # https://dfqfhj.slsblx.com:5173
```

Without `.cert/`, the dev server falls back to plain `http://localhost:5173` — fine for UI
work, but SSO login will not complete there.

### 3. Sign in

Open `https://dfqfhj.slsblx.com:5173` and use whichever route you like — the password form,
Google/Microsoft, or **SELISE Blocks**. All three land you on the dashboard.

## How auth works

Three sign-in routes, one outcome. Each ends with IAM setting the *same* HttpOnly session
cookie, so everything downstream (`/iam/me`, the 401 refresh-and-retry, logout) is identical
no matter how you signed in. They are not alternatives to choose between — they are all on.

```
password   →  POST /iam/v4/auth/login                          → session cookie
social     →  GET  /iam/v4/auth/social/initiate   → provider
           →  POST /iam/v4/auth/social/callback   (on /callback)        → session cookie
hosted     →  GET  /iam/v4/idp/initiate      (fetch, not a navigation — returns an authorize URL)
           →  redirect to iam.seliseblocks.com
           →  GET  /iam/v4/idp/callback      (on /login/callback)       → session cookie

then       →  GET  /iam/v4/iam/me            (the auth-state source of truth)
```

The two callbacks are separate routes and separate registered redirect URIs, so the flows
never collide. `VITE_BLOCKS_HOSTED_LOGIN=false` drops the hosted button and its two config
requirements (`VITE_BLOCKS_OIDC_CLIENT_ID`, `VITE_BLOCKS_REDIRECT_URI`); the embedded flows
derive their redirect from the live origin instead.

Which providers appear under "or continue with" comes from `GET /iam/v4/auth/login-options`
— a provider missing there is switched off on the project, not in this app.

Three rules the whole client layer is built on:

1. **The browser holds no token.** The session is an HttpOnly cookie, so every call goes out
   with `credentials: "include"` and the auth store carries nothing secret.
2. **`x-blocks-key` rides on every request** — the public project key.
3. **The API host must be same-site with the app domain**, or the cookie is never stored.
   `dfqfhj.slsblx.com` → `blocksapi.slsblx.com`. Using `api.seliseblocks.com` here would
   make every authenticated call 401 with no obvious cause.

A 401 triggers one session refresh and one retry;
a second 401 means genuinely signed out and routes to `/login`. Renewal goes to
`POST /iam/v4/oidc/token` (form-encoded, `grant_type=refresh_token&client_id=<VITE_BLOCKS_OIDC_CLIENT_ID>`).
A session started by the in-app forms has no OIDC client, which `oidc/token` refuses as
`invalid_client`, so that refusal falls back to `POST /iam/v4/auth/refresh` — see
`src/state/auth-store.ts`.

When IAM refuses the refresh token itself (`400 invalid_grant` from `oidc/token`,
`invalid_refresh_token` from `auth/refresh`) the session is over: whichever request asked
for the renewal, the app drops the signed-in user and lands on `/login` with a "session has
ended" notice — it does not wait for the access token to run out too. A network error or a
5xx does not count; the next attempt may succeed. Renewals are serialised across tabs with
a Web Lock, so two tabs never present the same refresh token at once.

## Layout

```
src/
  lib/
    env.ts             Client-safe config + same-site sanity checks
    blocks-client.ts   The one fetch wrapper: x-blocks-key, cookies, 401 refresh-and-retry
    tracked-fetch.ts   fetch + an entry in the request inspector
  state/
    auth-store.ts      De-duplicated refreshSession(); holds no token
    api-log.ts         In-memory request log (redacted) behind the API inspector
  features/
    auth/              Password/social/hosted login, MFA challenge, captcha, signup links
    users/ roles/ permissions/ orgs/ signup-links/ security/ iam-settings/   IAM
    data/              Gateway client, makeCrud, schema metadata → generic CRUD
    files/             DMS: presign/PUT/complete upload, versions, directories, objects, ACLs
    localization/      Runtime dictionaries, I18nProvider, language switcher
    notifications/     Notifier inbox + SignalR hub (live events) + Firebase web push
    mail/              Templated send, mailbox, templates
    logic/             Workflows, webhooks, executions, scheduler, functions, proxies
    agents/            Agent list, SSE chat, conversations, voice session
    utilities/         Magic links, sequences, geolocation, PDF/doc jobs, SMS, payments
    monitor/           Heartbeat sender + monitor CRUD
    os/                LMT traces/logs, secret store
    playground/        Request presets for every service
  pages/               One screen per area (see Routes)
  layout/app-shell.tsx Grouped sidebar, org + language switchers, bell, inspector
  sites/
    site.ts            Host → UI rule (hive.* → Hive, sig.* → Sig, anything else → Construct OS)
    current.ts         The UI this page shows, decided once at startup
    hive/              The Hive UI: Construct OS's screens in Hive's colour grade (hive.css)
    sig/               The Sig UI: theme, landing/sign-in page, top-bar shell, its pages
```

## One build, three UIs

The repo deploys one image to every domain on it, and the hostname picks the UI when the page
loads (`src/main.tsx`):

| Host | UI |
|---|---|
| `sig.<domain>` | **Sig** — its own landing/sign-in page, top-bar shell, Home and Profile |
| `hive.<domain>` | **Hive** — Construct OS's screens, named Hive, in honey/bronze/espresso |
| the default `*.slsblx.com` host, localhost | **Construct OS** — everything above, in teal |

- Each UI is a separate chunk, so a domain downloads only its own UI. A UI's colours live in
  `src/sites/<site>/<site>.css`, keyed on `<html data-site="<site>">`.
- Hive recolours Construct OS through the theme tokens: the shadcn ones (`--primary`, …) and
  the `--brand-*` ones the sign-in page and the dashboard hero use (`globals.css` holds
  Construct OS's values, `tailwind.config.js` exposes them as `brand-*` classes). New
  Construct OS screens should use those tokens rather than hex values, or Hive stays teal there.
- All UIs share everything below the screens: the API clients, the session and `features/*`.
  Sign-in behaviour lives in `features/auth/use-sign-in.ts`; each UI draws its own page.
- All domains are the **same project**: the same users and roles, and the session cookie on
  `blocksapi.<cookie domain>` is shared, so signing in on one signs you in on the others.
- Sig keeps the account routes (`/callback`, `/login/callback`, `/signup`, `/activate`,
  `/invitation`, `/forgot-password`, `/reset-password`) because IAM and the identity
  providers link to them; those screens are shared and take Sig's theme.
- Adding a Sig page: a route in `src/sites/sig/routes.tsx` and an entry in `SIG_NAV`
  (`src/sites/sig/shell.tsx`).
- Another host: map it with `VITE_SITE_BY_HOST=host=site,…` in the repo's Release secrets.
- Locally, `npm run dev` previews a UI with `?site=hive` or `?site=sig` (and back with
  `?site=construct`); deployed builds ignore the parameter.

Per custom domain, outside this repo: a verified domain in Blocks OS ticked on the repo in
Release, `VITE_BLOCKS_CUSTOM_DOMAIN_API_LABEL=blocksapi` in the prod secret set, and — for the
hosted login — `https://<host>/login/callback` registered on the OIDC client.

## Routes

| Path | Service | What it exercises |
|---|---|---|
| `/login`, `/callback`, `/login/callback`, `/signup`, `/invitation`, `/activate`, `/forgot-password`, `/reset-password` | IAM | All sign-in/up flows (public) |
| `/` | — | Dashboard: session, roles, a map of every test area |
| `/health` | all | One probe per service — reachable vs. permitted vs. down |
| `/users`, `/users/:id` | IAM | List, roles, **bulk roles**, activate/deactivate, resend activation, activity |
| `/roles`, `/permissions` | IAM | Role + permission CRUD, resource groups, feature catalogue |
| `/organizations`, `/one-click-signup` | IAM | Orgs, switch-org, signup-link configurations |
| `/security` | IAM | Change password (live policy check), TOTP, MFA method, sessions, activity, sign out everywhere |
| `/iam-settings` | IAM | Sign-up policy, org config (auto-join), MFA policy, client credentials, IdPs, OIDC clients |
| `/profile` | IAM + Data | Profile, salutation, language, photo (uploaded to DMS); Security (MFA, password), Sessions (devices, sign out) and History (account activity) tabs, as in blocks-iam |
| `/data` | Data | Schema browser → generic CRUD for any schema, bulk ops, GraphQL console, validations, regex, mock data |
| `/storage` | Data | File manager: folders, uploads, versions, rename/move/copy, trash, sharing, access policies |
| `/localization` | Localization | Languages/modules (public + tenant), dictionary browser, key lookup, missing keys |
| `/notifications` | Logic | Inbox, test send for any consumer-user configuration (picked from a dropdown) to users/roles/orgs/filters, live hub events, web push on/off for this browser |
| `/mail` | Logic + OS | Templated send (+attachments), mailbox, templates, mail servers |
| `/workflows` | Logic | Workflows, publish/versions, webhook trigger (live + draft), executions + logs, scheduler, functions, proxies |
| `/agents` | Agents | Streaming chat, conversation history, voice session token |
| `/utilities` | Utilities | Magic links, sequences, geolocation, HTML→PDF, document jobs, SMS, payments, subscriptions |
| `/build` | Release | Bundle vs. live `/version.json`, every injected `VITE_*` value |
| `/monitor` | Monitor | Heartbeat sender, heartbeat/request monitor CRUD, incidents, response time |
| `/observability` | OS | LMT traces (span waterfall) and logs for this project |
| `/secrets` | OS | Secret store: create, read value, rotate, lock, soft delete, audit |
| `/api-log` | — | Request inspector: every call, redacted, with trace ids → Observability |
| `/playground` | all | Any request as the signed-in user, with presets per service |

Static endpoints served by nginx for Monitor/Release checks: `GET /healthz` (`{"status":"ok"}`)
and `GET /version.json` (build metadata, never cached).

## Web push

No Firebase value lives in this repo. Blocks OS stores the project's Firebase settings, and
the app reads the public part from `GET /logic/v4/Notifier/push-web-config` at runtime.

1. **Firebase console:** enable *Cloud Messaging API (V1)*, generate a service account key
   (Project settings → Service accounts), register a web app (its `firebaseConfig`), and
   generate a Web Push certificate key pair (Cloud Messaging → *VAPID* key).
2. **Blocks OS → Notifications → Push settings** for this project: upload the key, paste the
   web config and the VAPID key, switch Push and Web on.
3. **Blocks OS → Notifications:** a configuration with the Push channel, its title/body as
   localization keys, audience *Consumer users*.
4. **This app → Notifications → Push on this browser → Turn on push**, then send yourself a
   notification with that configuration's name.

`public/firebase-messaging-sw.js` shows pushes while no tab is visible. It gets the config
and the SDK version from its query string, so it never needs editing. Turning push on is per
user and per browser; sign-out removes the device from Blocks first.

## Release build args

Release passes `ci_build=<env>` (from the branch) plus every key in the repo's secret set
as `--build-arg`. Kaniko drops args the Dockerfile does not declare, so every variable the
app reads is declared there; `package.json` has a `build:<env>` script for each environment
Release can map a branch to (`dev`, `test`, `stg`, `iat`, `uat`, `prodshadow`, `preprod`,
`prod`). See `.env.example` for the optional knobs.

## Tests and coverage

`npm test` runs the Vitest unit tests (plain Node, fixed config from `vitest.config.ts`, so
no `.env` needed). `npm run test:coverage` also writes `coverage/lcov.info`.

In the Release pipeline, the unit-test step runs `npm run blocks:test` before the SonarQube
scan. That script writes `coverage/lcov.info` even when a test fails, and
`sonar-project.properties` points the scan at it. The report is not committed.

## Deploying

`npm run build` emits `dist/`. It's a SPA with client-side routing, so the host must rewrite
unknown paths to `index.html` — otherwise `/login/callback` 404s and login breaks.
`staticwebapp.config.json` covers Azure Static Web Apps; nginx equivalent:

```nginx
location / { try_files $uri $uri/ /index.html; }
```

Production uses `.env` as-is (`VITE_BLOCKS_REDIRECT_URI=https://dfqfhj.slsblx.com/login/callback`),
which the OIDC client registers alongside the `:5173` dev origin.

## Known advisory

`npm audit` reports a high-severity advisory on `react-router` (GHSA-qwww-vcr4-c8h2). It
affects **RSC mode** — server actions in the React Router framework runtime. This app uses
`createBrowserRouter` in SPA mode with no server actions, so the vulnerable path isn't
reachable. There is no patched 7.x release yet; the dependency is pinned to the latest 7.x
so every other fix is present.
