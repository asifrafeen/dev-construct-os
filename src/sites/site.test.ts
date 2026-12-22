import { describe, expect, it } from 'vitest';
import { DEFAULT_SITE, isSiteId, parseSiteMap, resolveSite, SITE_NAMES, SITES } from './site';

describe('resolveSite', () => {
  it('shows the sig UI on a sig.* host', () => {
    expect(resolveSite('sig.asifrafeen.online')).toBe('sig');
  });

  it('shows the Hive UI on a hive.* host', () => {
    expect(resolveSite('hive.asifrafeen.online')).toBe('hive');
  });

  it.each([
    'dfqfhj-ehxqx.slsblx.com',
    'prod-test.asifrafeen.online',
    'localhost',
    '127.0.0.1',
    '',
  ])('falls back to the default UI on %s', (host) => {
    expect(resolveSite(host)).toBe(DEFAULT_SITE);
  });

  it('ignores case, a trailing dot and a port', () => {
    expect(resolveSite('SIG.AsifRafeen.Online.')).toBe('sig');
    expect(resolveSite('sig.asifrafeen.online:5173')).toBe('sig');
  });

  it('matches only the first label, not a label further in', () => {
    expect(resolveSite('app.sig.asifrafeen.online')).toBe(DEFAULT_SITE);
    expect(resolveSite('signup.asifrafeen.online')).toBe(DEFAULT_SITE);
  });

  it('does not treat inherited object keys as labels', () => {
    expect(resolveSite('constructor.example.com')).toBe(DEFAULT_SITE);
    expect(resolveSite('__proto__.example.com')).toBe(DEFAULT_SITE);
  });

  it('lets an exact host from the map win over the label rule', () => {
    const map = parseSiteMap('sig.asifrafeen.online=construct,portal.example.com=sig');
    expect(resolveSite('sig.asifrafeen.online', map)).toBe('construct');
    expect(resolveSite('portal.example.com', map)).toBe('sig');
    expect(resolveSite('hive.asifrafeen.online', map)).toBe('hive');
  });
});

describe('parseSiteMap', () => {
  it('reads host=site pairs, trimming and lowercasing', () => {
    const map = parseSiteMap(' Portal.Example.com = SIG , admin.example.com=construct ');
    expect([...map]).toEqual([
      ['portal.example.com', 'sig'],
      ['admin.example.com', 'construct'],
    ]);
  });

  it('skips entries with an unknown site, no host or no separator', () => {
    expect([...parseSiteMap('a.example.com=nope,=sig,b.example.com,,c.example.com=sig')]).toEqual([
      ['c.example.com', 'sig'],
    ]);
  });

  it('is empty for an unset or blank value', () => {
    expect(parseSiteMap(undefined).size).toBe(0);
    expect(parseSiteMap('  ').size).toBe(0);
  });
});

describe('site ids', () => {
  it('names every site', () => {
    for (const site of SITES) expect(SITE_NAMES[site]).toBeTruthy();
  });

  it('recognises only known ids', () => {
    expect(isSiteId('sig')).toBe(true);
    expect(isSiteId('hive')).toBe(true);
    expect(isSiteId('construct')).toBe(true);
    expect(isSiteId('honey')).toBe(false);
    expect(isSiteId('')).toBe(false);
  });

  it('gives each site its own name', () => {
    expect(new Set(SITES.map((site) => SITE_NAMES[site])).size).toBe(SITES.length);
  });
});
