/**
 * Client-safe Blocks configuration.
 *
 * Every value here ships in the bundle. The project key is a public identifier; the
 * impersonated project token (PTOK) and the account password are CLI-only and must
 * never reach this file.
 */

const trimSlash = (s: string) => {
  let end = s.length;
  while (end > 0 && s[end - 1] === '/') end--;
  return s.slice(0, end);
};

/** Second-level labels that sit under a country code as a public suffix ("co.uk", "com.bd"). */
const SECOND_LEVEL_SUFFIXES = new Set(['ac', 'co', 'com', 'edu', 'go', 'gov', 'ne', 'net', 'or', 'org']);

function isPublicSuffix(name: string): boolean {
  const labels = name.split('.');
  if (labels.length === 1) return true;
  return labels.length === 2 && labels[1].length === 2 && SECOND_LEVEL_SUFFIXES.has(labels[0]);
}

/** localhost, a bare name or an IP address: a developer machine, never a deployed domain. */
function isLocalHost(host: string): boolean {
  return !host || !host.includes('.') || host.includes(':') || /^[\d.]+$/.test(host);
}

/**
 * The cookie domain of a site host, the way Blocks OS works it out when it sets up a custom
 * domain: the parent of the host ("asif.example.com" → "example.com"), unless the host is
 * already registrable ("example.com", "example.co.uk"), in which case it is its own.
 */
export function cookieDomainOf(host: string): string {
  const dot = host.indexOf('.');
  if (dot < 0) return host;
  const parent = host.slice(dot + 1);
  return isPublicSuffix(parent) ? host : parent;
}

/**
 * The Blocks API this page has to call. IAM keeps the session in a cookie on the API host,
 * and the browser only stores it when the API is same-site with the page, so every domain
 * the app is served from needs its own API host:
 *
 * - the domain the build was configured for (any host under the configured API's parent,
 *   e.g. `*.dev.slsblx.com` for `https://blocksapi.dev.slsblx.com`) uses the configured URL;
 * - a custom domain uses the host Blocks OS created for it when the domain was set up,
 *   `<label>.<cookie domain>` (e.g. `https://dev-blocksapi.example.com` for
 *   `asif.example.com`, where the label is the environment's CNAME label);
 * - localhost and IP addresses keep the configured URL (local development).
 */
export function resolveApiUrl(configured: string, host: string, label: string): string {
  if (!configured || !label || isLocalHost(host)) return configured;
  let apiSite: string;
  try {
    apiSite = cookieDomainOf(new URL(configured).hostname.toLowerCase());
  } catch {
    return configured;
  }
  if (host === apiSite || host.endsWith(`.${apiSite}`)) return configured;
  return `https://${label}.${cookieDomainOf(host)}`;
}

/**
 * The hosted-login callback for this page: the configured one on its own host, otherwise the
 * same path on this origin. Each origin's callback must be registered on the OIDC client.
 */
export function resolveRedirectUri(configured: string, origin: string, host: string): string {
  if (!configured || !origin || isLocalHost(host)) return configured;
  try {
    const url = new URL(configured);
    return url.hostname.toLowerCase() === host ? configured : `${origin}${url.pathname}`;
  } catch {
    return configured;
  }
}

const pageHost = (globalThis.location?.hostname ?? '').toLowerCase();
const pageOrigin = globalThis.location?.origin ?? '';

export const BLOCKS = {
  /**
   * The Blocks API for the domain this page is served from (see resolveApiUrl): the
   * configured VITE_BLOCKS_API_URL on its own domain, `<label>.<cookie domain>` on a custom one.
   */
  apiUrl: resolveApiUrl(
    trimSlash(import.meta.env.VITE_BLOCKS_API_URL ?? ''),
    pageHost,
    (import.meta.env.VITE_BLOCKS_CUSTOM_DOMAIN_API_LABEL ?? '').trim() || 'blocksapi',
  ),
  /** Project tenant id, sent as `x-blocks-key` on every Blocks call. */
  projectKey: import.meta.env.VITE_BLOCKS_PROJECT_KEY ?? '',
  /** OIDC clientId of the project's blocks-oidc identity provider. */
  oidcClientId: import.meta.env.VITE_BLOCKS_OIDC_CLIENT_ID ?? '',
  /** Must match a registered redirectUri byte-for-byte; follows the page's origin on a custom domain. */
  redirectUri: resolveRedirectUri(import.meta.env.VITE_BLOCKS_REDIRECT_URI ?? '', pageOrigin, pageHost),
  /**
   * Offer "Continue with SELISE Blocks" (the hosted login page) alongside the
   * embedded password form and the social buttons. On by default; set
   * VITE_BLOCKS_HOSTED_LOGIN=false to hide it and keep login fully in-app.
   *
   * The three flows are not alternatives — they all end in the same session
   * cookie and land on different routes (/callback vs /login/callback), so they
   * coexist. This switch is a presentation choice, not a compatibility one.
   */
  hostedLogin: import.meta.env.VITE_BLOCKS_HOSTED_LOGIN !== 'false',
  /**
   * Free-form build-pipeline probe. Carries no behaviour — the login page prints
   * it verbatim so a running image visibly reports which --build-arg values it
   * was built from. Empty when the build did not supply one.
   */
  extraArg: import.meta.env.VITE_BLOCKS_EXTRA_ARG ?? '',
} as const;

/**
 * Same URL with any explicit port dropped (https://host:5173/x → https://host/x).
 * IAM rejects a redirectUri that carries a port, so the initiate call sends this form.
 */
export function withoutPort(url: string): string {
  try {
    const u = new URL(url);
    u.port = '';
    const out = u.toString();
    // URL always renders a bare origin with a trailing slash — don't invent one.
    return out.endsWith('/') && !url.endsWith('/') ? out.slice(0, -1) : out;
  } catch {
    return url;
  }
}

export const IAM_BASE = `${BLOCKS.apiUrl}/iam/v4`;
export const DATA_BASE = `${BLOCKS.apiUrl}/data/v4`;
export const LOCALIZATION_BASE = `${BLOCKS.apiUrl}/localization/v4`;

/** Config problems worth surfacing in the UI instead of failing as an opaque 400/401. */
export function configIssues(): string[] {
  const issues: string[] = [];
  if (!BLOCKS.apiUrl) issues.push('VITE_BLOCKS_API_URL is not set.');
  if (!BLOCKS.projectKey) issues.push('VITE_BLOCKS_PROJECT_KEY is not set.');
  // Both only feed the hosted flow — the embedded password and social logins
  // derive their redirect from the live origin and need no OIDC client.
  if (BLOCKS.hostedLogin) {
    if (!BLOCKS.oidcClientId)
      issues.push(
        'VITE_BLOCKS_OIDC_CLIENT_ID is not set — run `npm run blocks:configure-oidc` and paste the clientId into .env, or set VITE_BLOCKS_HOSTED_LOGIN=false.',
      );
    if (!BLOCKS.redirectUri) issues.push('VITE_BLOCKS_REDIRECT_URI is not set.');
  }

  // Falls back to the live origin so the same-site check still runs with the
  // hosted flow switched off, where there is no configured redirect URI.
  const appUrl = BLOCKS.redirectUri || globalThis.location.origin;
  if (BLOCKS.apiUrl && appUrl) {
    const registrable = (host: string) => host.split('.').slice(-2).join('.');
    try {
      const api = registrable(new URL(BLOCKS.apiUrl).hostname);
      const app = registrable(new URL(appUrl).hostname);
      if (api !== app) {
        issues.push(
          `VITE_BLOCKS_API_URL (${api}) is not same-site with the app domain (${app}) — ` +
            'the SSO session cookie will never be stored. Use https://blocksapi.' + app + '.',
        );
      }
    } catch {
      issues.push('VITE_BLOCKS_API_URL or VITE_BLOCKS_REDIRECT_URI is not a valid URL.');
    }
  }
  return issues;
}
