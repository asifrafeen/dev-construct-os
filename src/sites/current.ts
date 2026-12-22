import { parseSiteMap, resolveSite, isSiteId, SITE_NAMES, type SiteId } from './site';

/** Session key of the local-development override (`?site=sig`), so it survives navigation. */
const DEV_OVERRIDE_KEY = 'construct-os:site';

/**
 * In `npm run dev` only, `?site=<id>` previews another UI on the local domain; it sticks for
 * the tab until `?site=` names another one. A deployed build ignores it, so a link can't
 * switch a production domain's UI.
 */
function devOverride(): SiteId | null {
  if (!import.meta.env.DEV) return null;
  try {
    const requested = new URLSearchParams(globalThis.location?.search ?? '').get('site')?.toLowerCase();
    if (requested && isSiteId(requested)) {
      sessionStorage.setItem(DEV_OVERRIDE_KEY, requested);
      return requested;
    }
    const stored = sessionStorage.getItem(DEV_OVERRIDE_KEY);
    return stored && isSiteId(stored) ? stored : null;
  } catch {
    return null;
  }
}

/** The UI this page shows, decided once at startup. */
export const CURRENT_SITE: SiteId =
  devOverride() ??
  resolveSite(globalThis.location?.hostname ?? '', parseSiteMap(import.meta.env.VITE_SITE_BY_HOST));

/** The app's name on this domain, for copy shared by both UIs. */
export const CURRENT_SITE_NAME = SITE_NAMES[CURRENT_SITE];
