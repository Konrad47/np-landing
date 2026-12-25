import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Article } from '@/content/content';
import { pageMetadata, siteOrigin } from '@/lib/site';
import { articleStructuredData, structuredData } from '@/lib/structured-data';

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

describe('article search data', () => {
  afterEach(() => vi.unstubAllEnvs());

  const origin = 'https://example.pl';
  const cover = '/img/artykuly/sen-udostepnianie-abc.jpg';

  it('describes an article page as type article with its date and own picture', () => {
    vi.stubEnv('SITE_URL', origin);
    const metadata = pageMetadata({
      path: '/artykuly/sen',
      title: 'Sen',
      description: 'O śnie.',
      type: 'article',
      publishedTime: '2026-12-03',
      image: { path: cover, width: 1200, height: 630, alt: 'Okładka' },
    });
    expect(metadata.openGraph).toMatchObject({
      type: 'article',
      publishedTime: '2026-12-03',
      images: [{ url: origin + cover, width: 1200, height: 630, alt: 'Okładka' }],
    });
    expect(metadata.twitter).toMatchObject({ images: [{ url: origin + cover, alt: 'Okładka' }] });
  });

  it('builds a BlogPosting whose author is the practice’s person', () => {
    vi.stubEnv('SITE_URL', origin);
    const article = {
      tytul: 'Sen',
      wstep: 'O śnie.',
      data: '2026-12-03',
      adres: 'sen',
      okladka: { files: [], width: 0, height: 0, sharing: { file: cover, width: 1200, height: 630 } },
    } as unknown as Article;
    const person = (structuredData()['@graph'] as unknown as Record<string, unknown>[]).find((node) => node['@type'] === 'Person');
    expect(articleStructuredData(article)).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: 'Sen',
      description: 'O śnie.',
      datePublished: '2026-12-03',
      image: origin + cover,
      author: { '@type': 'Person', '@id': person?.['@id'], name: 'Natalia Pisarek', url: origin + '/' },
      mainEntityOfPage: origin + '/artykuly/sen',
      inLanguage: 'pl',
    });
  });
});
