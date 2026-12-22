import { StrictMode, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { CURRENT_SITE, CURRENT_SITE_NAME } from '@/sites/current';
import type { SiteId } from '@/sites/site';
import './styles/globals.css';

// Apply the stored theme before first paint so there's no light-mode flash.
const stored = localStorage.getItem('theme');
const prefersDark = globalThis.matchMedia('(prefers-color-scheme: dark)').matches;
document.documentElement.classList.toggle('dark', stored ? stored === 'dark' : prefersDark);

// The hostname picks the UI (see src/sites/site.ts). Marked on <html> before the UI loads,
// so its theme applies from the first paint.
document.documentElement.dataset.site = CURRENT_SITE;
document.title = CURRENT_SITE_NAME;

/** Each UI is its own chunk, so a domain downloads only the UI it shows. */
const UIS: Record<SiteId, () => Promise<{ default: ComponentType }>> = {
  construct: () => import('./App'),
  hive: () => import('./sites/hive/app'),
  sig: () => import('./sites/sig/app'),
};

void UIS[CURRENT_SITE]().then(({ default: App }) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
