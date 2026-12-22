/**
 * Which UI a page shows.
 *
 * One build serves every domain the repo is deployed to (Blocks Release deploys the same
 * image to the default *.slsblx.com host and to each custom domain), so the UI is picked
 * at startup from the page's hostname, not at build time. Everything below the UI — the
 * Blocks API clients, the session, features/* — is shared, so every UI talks to the same
 * project with the same users.
 */

export const SITES = ['construct', 'hive', 'sig'] as const;
export type SiteId = (typeof SITES)[number];

/** The Construct OS UI: the default domain, localhost and anything not mapped below. */
export const DEFAULT_SITE: SiteId = 'construct';

/** Shown in the tab title and wherever a page names the app. */
export const SITE_NAMES: Record<SiteId, string> = {
  construct: 'Construct OS',
  hive: 'Hive',
  sig: 'Sig',
};

/**
 * First hostname label → UI, so `hive.<any domain>` and `sig.<any domain>` work without
 * build configuration. Hive is Construct OS's screens in its own colour grade
 * (src/sites/hive); Sig is a UI of its own (src/sites/sig).
 */
const SITE_BY_LABEL: Readonly<Record<string, SiteId>> = {
  hive: 'hive',
  sig: 'sig',
};

export function isSiteId(value: string): value is SiteId {
  return (SITES as readonly string[]).includes(value);
}

/** Lowercase, without a trailing dot or a port: the form the maps are keyed by. */
function normalizeHost(host: string): string {
  return host.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
}

/**
 * Parses VITE_SITE_BY_HOST, `host=site` pairs separated by commas
 * (`app.example.com=sig, admin.example.com=construct`). Entries with an unknown site or no
 * host are skipped rather than failing the page: a typo falls back to the label rule.
 */
export function parseSiteMap(raw: string | undefined): Map<string, SiteId> {
  const map = new Map<string, SiteId>();
  for (const entry of (raw ?? '').split(',')) {
    const [host, site] = entry.split('=').map((part) => part?.trim() ?? '');
    const key = normalizeHost(host ?? '');
    const value = (site ?? '').toLowerCase();
    if (key && isSiteId(value)) map.set(key, value);
  }
  return map;
}

/** An exact host from VITE_SITE_BY_HOST wins, then the first label, then the default. */
export function resolveSite(host: string, byHost: ReadonlyMap<string, SiteId> = new Map()): SiteId {
  const normalized = normalizeHost(host);
  const exact = byHost.get(normalized);
  if (exact) return exact;
  if (!normalized.includes('.')) return DEFAULT_SITE;
  const label = normalized.slice(0, normalized.indexOf('.'));
  return Object.hasOwn(SITE_BY_LABEL, label) ? SITE_BY_LABEL[label] : DEFAULT_SITE;
}
