import { describe, expect, it } from 'vitest';
import { siteOrigin } from '@/lib/site';

describe('siteOrigin', () => {
  it('accepts a plain https address and treats empty as no domain', () => {
    expect(siteOrigin('https://example.pl')).toBe('https://example.pl');
    expect(siteOrigin('https://example.pl/')).toBe('https://example.pl');
    expect(siteOrigin('')).toBe('');
    expect(siteOrigin(undefined)).toBe('');
  });

  it('stops with a message for http, a path, a query, a login or a non-address', () => {
    for (const bad of ['http://example.pl', 'https://example.pl/strona', 'https://example.pl/?a=1', 'https://user:pass@example.pl', 'example.pl']) {
      expect(() => siteOrigin(bad), bad).toThrow(/SITE_URL must be a plain https address/);
    }
  });
});
