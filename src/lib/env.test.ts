import { describe, expect, it, vi } from 'vitest';
import {
  BLOCKS,
  DATA_BASE,
  IAM_BASE,
  LOCALIZATION_BASE,
  configIssues,
  cookieDomainOf,
  resolveApiUrl,
  resolveRedirectUri,
  withoutPort,
} from './env';

describe('BLOCKS', () => {
  it('reads the build-time config, without the trailing slash on the API URL', () => {
    expect(BLOCKS.apiUrl).toBe('https://blocksapi.example.com');
    expect(BLOCKS.projectKey).toBe('test-project-key');
    expect(BLOCKS.hostedLogin).toBe(true);
  });

  it('derives the service bases from the API URL', () => {
    expect(IAM_BASE).toBe('https://blocksapi.example.com/iam/v4');
    expect(DATA_BASE).toBe('https://blocksapi.example.com/data/v4');
    expect(LOCALIZATION_BASE).toBe('https://blocksapi.example.com/localization/v4');
  });
});

describe('trailing-slash trimming', () => {
  it.each([
    ['https://a.io', 'https://a.io'],
    ['https://a.io/', 'https://a.io'],
    ['https://a.io///', 'https://a.io'],
    ['///', ''],
    ['', ''],
  ])('%j → %j', async (input, expected) => {
    vi.resetModules();
    vi.stubEnv('VITE_BLOCKS_API_URL', input);
    const fresh = await import('./env');
    expect(fresh.BLOCKS.apiUrl).toBe(expected);
  });
});

describe('withoutPort', () => {
  it('drops an explicit port and keeps the path', () => {
    expect(withoutPort('https://app.example.com:5173/login/callback')).toBe('https://app.example.com/login/callback');
  });

  it('does not invent a trailing slash for a bare origin', () => {
    expect(withoutPort('https://app.example.com:5173')).toBe('https://app.example.com');
    expect(withoutPort('https://app.example.com:5173/')).toBe('https://app.example.com/');
  });

  it('returns anything that is not a URL unchanged', () => {
    expect(withoutPort('not a url')).toBe('not a url');
  });
});

describe('configIssues', () => {
  it('has nothing to report for a complete, same-site config', () => {
    expect(configIssues()).toEqual([]);
  });

  it('flags an API domain that is not same-site with the app', async () => {
    vi.resetModules();
    vi.stubEnv('VITE_BLOCKS_REDIRECT_URI', 'https://app.other.org/login/callback');
    const fresh = await import('./env');
    const issues = fresh.configIssues();
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatch(/\(example\.com\) is not same-site with the app domain \(other\.org\)/);
    expect(issues[0]).toContain('https://blocksapi.other.org');
  });

  it('reports every missing value', async () => {
    vi.resetModules();
    vi.stubEnv('VITE_BLOCKS_API_URL', '');
    vi.stubEnv('VITE_BLOCKS_PROJECT_KEY', '');
    vi.stubEnv('VITE_BLOCKS_OIDC_CLIENT_ID', '');
    vi.stubEnv('VITE_BLOCKS_REDIRECT_URI', '');
    vi.stubGlobal('location', { origin: 'https://app.example.com' });
    const fresh = await import('./env');
    expect(fresh.configIssues()).toEqual([
      'VITE_BLOCKS_API_URL is not set.',
      'VITE_BLOCKS_PROJECT_KEY is not set.',
      expect.stringMatching(/^VITE_BLOCKS_OIDC_CLIENT_ID is not set/),
      'VITE_BLOCKS_REDIRECT_URI is not set.',
    ]);
  });

  it('accepts a same-site API, and skips the OIDC checks when hosted login is off', async () => {
    vi.resetModules();
    vi.stubEnv('VITE_BLOCKS_API_URL', 'https://blocksapi.example.org');
    vi.stubEnv('VITE_BLOCKS_HOSTED_LOGIN', 'false');
    vi.stubEnv('VITE_BLOCKS_OIDC_CLIENT_ID', '');
    vi.stubEnv('VITE_BLOCKS_REDIRECT_URI', '');
    vi.stubGlobal('location', { origin: 'https://app.example.org' });
    const fresh = await import('./env');
    expect(fresh.configIssues()).toEqual([]);
  });

  it('reports a malformed URL', async () => {
    vi.resetModules();
    vi.stubEnv('VITE_BLOCKS_REDIRECT_URI', 'not a url');
    const fresh = await import('./env');
    expect(fresh.configIssues()).toEqual(['VITE_BLOCKS_API_URL or VITE_BLOCKS_REDIRECT_URI is not a valid URL.']);
  });
});

describe('cookieDomainOf', () => {
  it.each([
    ['asif.asifrafeen.online', 'asifrafeen.online'],
    ['test-asif.asifrafeen.online', 'asifrafeen.online'],
    ['djskjb-ehxqx.dev.slsblx.com', 'dev.slsblx.com'],
    ['example.com', 'example.com'],
    ['app.example.co.uk', 'example.co.uk'],
    ['example.co.uk', 'example.co.uk'],
    ['localhost', 'localhost'],
  ])('%s → %s', (host, expected) => {
    expect(cookieDomainOf(host)).toBe(expected);
  });
});

describe('resolveApiUrl', () => {
  const configured = 'https://blocksapi.dev.slsblx.com';
  const label = 'dev-blocksapi';

  it('keeps the configured API on the domain it belongs to', () => {
    expect(resolveApiUrl(configured, 'djskjb-ehxqx.dev.slsblx.com', label)).toBe(configured);
    expect(resolveApiUrl(configured, 'dev.slsblx.com', label)).toBe(configured);
  });

  it("uses the API host Blocks OS created for each custom domain", () => {
    expect(resolveApiUrl(configured, 'asif.asifrafeen.online', label)).toBe('https://dev-blocksapi.asifrafeen.online');
    expect(resolveApiUrl(configured, 'test-asif.asifrafeen.online', label)).toBe('https://dev-blocksapi.asifrafeen.online');
    expect(resolveApiUrl(configured, 'asif.ashikmostofa.com', label)).toBe('https://dev-blocksapi.ashikmostofa.com');
    expect(resolveApiUrl(configured, 'example.com', label)).toBe('https://dev-blocksapi.example.com');
  });

  it('keeps the configured API for local development and odd input', () => {
    expect(resolveApiUrl(configured, 'localhost', label)).toBe(configured);
    expect(resolveApiUrl(configured, '127.0.0.1', label)).toBe(configured);
    expect(resolveApiUrl(configured, '', label)).toBe(configured);
    expect(resolveApiUrl('', 'asif.asifrafeen.online', label)).toBe('');
    expect(resolveApiUrl('not a url', 'asif.asifrafeen.online', label)).toBe('not a url');
    expect(resolveApiUrl(configured, 'asif.asifrafeen.online', '')).toBe(configured);
  });
});

describe('resolveRedirectUri', () => {
  const configured = 'https://djskjb-ehxqx.dev.slsblx.com/login/callback';

  it('keeps the configured callback on its own host', () => {
    expect(resolveRedirectUri(configured, 'https://djskjb-ehxqx.dev.slsblx.com', 'djskjb-ehxqx.dev.slsblx.com')).toBe(configured);
  });

  it('moves the callback to the page origin on any other domain', () => {
    expect(resolveRedirectUri(configured, 'https://asif.ashikmostofa.com', 'asif.ashikmostofa.com')).toBe(
      'https://asif.ashikmostofa.com/login/callback',
    );
  });

  it('keeps the configured callback for local development and odd input', () => {
    expect(resolveRedirectUri(configured, 'http://localhost:5173', 'localhost')).toBe(configured);
    expect(resolveRedirectUri('', 'https://asif.ashikmostofa.com', 'asif.ashikmostofa.com')).toBe('');
    expect(resolveRedirectUri('not a url', 'https://asif.ashikmostofa.com', 'asif.ashikmostofa.com')).toBe('not a url');
  });
});

describe('BLOCKS on a custom domain', () => {
  it('calls that domain\'s API host and uses its own callback, with every service base following', async () => {
    vi.resetModules();
    vi.stubEnv('VITE_BLOCKS_API_URL', 'https://blocksapi.dev.slsblx.com');
    vi.stubEnv('VITE_BLOCKS_REDIRECT_URI', 'https://djskjb-ehxqx.dev.slsblx.com/login/callback');
    vi.stubEnv('VITE_BLOCKS_CUSTOM_DOMAIN_API_LABEL', 'dev-blocksapi');
    vi.stubGlobal('location', { hostname: 'test-asif.asifrafeen.online', origin: 'https://test-asif.asifrafeen.online' });
    const fresh = await import('./env');
    expect(fresh.BLOCKS.apiUrl).toBe('https://dev-blocksapi.asifrafeen.online');
    expect(fresh.IAM_BASE).toBe('https://dev-blocksapi.asifrafeen.online/iam/v4');
    expect(fresh.BLOCKS.redirectUri).toBe('https://test-asif.asifrafeen.online/login/callback');
    expect(fresh.configIssues()).toEqual([]);
  });

  it('keeps the build-time config on the default domain', async () => {
    vi.resetModules();
    vi.stubEnv('VITE_BLOCKS_API_URL', 'https://blocksapi.dev.slsblx.com');
    vi.stubEnv('VITE_BLOCKS_REDIRECT_URI', 'https://djskjb-ehxqx.dev.slsblx.com/login/callback');
    vi.stubGlobal('location', { hostname: 'djskjb-ehxqx.dev.slsblx.com', origin: 'https://djskjb-ehxqx.dev.slsblx.com' });
    const fresh = await import('./env');
    expect(fresh.BLOCKS.apiUrl).toBe('https://blocksapi.dev.slsblx.com');
    expect(fresh.BLOCKS.redirectUri).toBe('https://djskjb-ehxqx.dev.slsblx.com/login/callback');
  });

  it("defaults the label to blocksapi when the build doesn't set one", async () => {
    vi.resetModules();
    vi.stubGlobal('location', { hostname: 'asif.ashikmostofa.com', origin: 'https://asif.ashikmostofa.com' });
    const fresh = await import('./env');
    expect(fresh.BLOCKS.apiUrl).toBe('https://blocksapi.ashikmostofa.com');
  });
});
