import { afterEach, describe, expect, it, vi } from 'vitest';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { contact } from '@/content/contact';
import { articles, ustawieniaSeo } from '@/content/content';
import { pageMetadata, pages, sharingImage } from '@/lib/site';
import { structuredData, structuredDataJson } from '@/lib/structured-data';

const domain = 'https://example.pl';

function withDomain() {
  vi.stubEnv('SITE_URL', domain);
}
function withoutDomain() {
  vi.stubEnv('SITE_URL', '');
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('pageMetadata', () => {
  it('without a domain is noindex and has no canonical, sharing address or picture', () => {
    withoutDomain();
    const meta = pageMetadata(pages.home);
    expect(meta.robots).toEqual({ index: false, follow: false });
    expect(meta.alternates).toBeUndefined();
    expect(meta.twitter).toBeUndefined();
    expect(meta.openGraph).not.toHaveProperty('url');
    expect(meta.openGraph).not.toHaveProperty('images');
    expect(meta.title).toBe(pages.home.title);
  });

  it('with a domain has canonical, sharing address, a described picture and a large Twitter card', () => {
    withDomain();
    const meta = pageMetadata(pages.patient);
    expect(meta.robots).toEqual({ index: true, follow: true });
    expect(meta.alternates?.canonical).toBe(`${domain}/dla-pacjenta`);
    expect(meta.openGraph).toMatchObject({
      url: `${domain}/dla-pacjenta`,
      title: pages.patient.title,
      description: pages.patient.description,
      images: [{ url: domain + sharingImage.path, width: 1200, height: 630, alt: sharingImage.alt }],
    });
    expect(meta.twitter).toMatchObject({ card: 'summary_large_image' });
    expect(pageMetadata(pages.home).openGraph).toMatchObject({ title: pages.home.share.title, url: `${domain}/` });
  });

  it('takes titles, descriptions, sharing texts and the picture description from Ustawienia SEO', () => {
    const seo = ustawieniaSeo;
    expect(pages.home).toMatchObject({
      title: seo.stronaGlowna.tytul,
      description: seo.stronaGlowna.opis,
      share: { title: seo.stronaGlowna.tytulUdostepniania, description: seo.stronaGlowna.opisUdostepniania },
    });
    expect(pages.patient).toMatchObject({ title: seo.dlaPacjenta.tytul, description: seo.dlaPacjenta.opis });
    expect(pages.privacy.title).toBe(seo.prywatnosc.tytul);
    expect(pages.notFound.title).toBe(seo.strona404.tytul);
    expect(sharingImage.alt).toBe(seo.opisObrazka);
    expect(pages.home.title).toBe('Psycholog Lublin i online | Psychoterapia CBT – Natalia Pisarek');
  });

  it('keeps the privacy page noindex without a canonical link, also with a domain', () => {
    withDomain();
    const meta = pageMetadata(pages.privacy);
    expect(meta.robots).toEqual({ index: false, follow: false });
    expect(meta.alternates).toBeUndefined();
    expect(meta.openGraph).toBeUndefined();
    expect(meta.description).toBeUndefined();
  });
});

describe('robots.txt and sitemap', () => {
  it('allows crawling and names the sitemap only with a domain', () => {
    withoutDomain();
    expect(robots()).toEqual({ rules: { userAgent: '*', allow: '/' } });
    withDomain();
    expect(robots()).toMatchObject({ rules: { userAgent: '*', allow: '/' }, sitemap: `${domain}/sitemap.xml` });
  });

  it('lists the indexed pages, the articles list and every article with a domain, and answers 404 without one', () => {
    withDomain();
    expect(sitemap().map((entry) => entry.url)).toEqual([
      `${domain}/`,
      `${domain}/dla-pacjenta`,
      `${domain}/artykuly`,
      ...articles.map((article) => `${domain}/artykuly/${article.adres}`),
    ]);
    expect(articles).toHaveLength(4);
    withoutDomain();
    expect(() => sitemap()).toThrow(/NEXT_HTTP_ERROR_FALLBACK;404/);
  });

  it('leaves the articles out of the sitemap when none is published', async () => {
    withDomain();
    vi.resetModules();
    vi.doMock('@/content/content', async (importOriginal) => {
      const original = await importOriginal<typeof import('@/content/content')>();
      const { visibilityOf } = await import('@/content/visibility');
      return { ...original, articles: [], visibility: visibilityOf({ ...original, artykulyStrona: original.articlesPage }, 0) };
    });
    try {
      const fresh = (await import('@/app/sitemap')).default;
      expect(fresh().map((entry) => entry.url)).toEqual([`${domain}/`, `${domain}/dla-pacjenta`]);
    } finally {
      vi.doUnmock('@/content/content');
      vi.resetModules();
    }
  });

  it('leaves Dla pacjenta and the articles out of the sitemap while they are hidden', async () => {
    withDomain();
    vi.resetModules();
    vi.doMock('@/content/content', async (importOriginal) => {
      const original = await importOriginal<typeof import('@/content/content')>();
      const { visibilityOf } = await import('@/content/visibility');
      const hidden = { wlaczony: false };
      return { ...original, visibility: visibilityOf({ dlaPacjenta: hidden, artykulyStrona: hidden }, original.articles.length) };
    });
    try {
      const fresh = (await import('@/app/sitemap')).default;
      expect(fresh().map((entry) => entry.url)).toEqual([`${domain}/`]);
    } finally {
      vi.doUnmock('@/content/content');
      vi.resetModules();
    }
  });
});

type Node = Record<string, unknown> & { '@type': string; '@id'?: string };

function graph(): Node[] {
  return structuredData()['@graph'] as unknown as Node[];
}

describe('structured data', () => {
  it('describes the business with two places and the price, linked both ways with a typed person', () => {
    withoutDomain();
    const [business, person] = graph() as [Node, Node];
    expect(business['@type']).toBe('LocalBusiness');
    expect(business.telephone).toBe(contact.phone.number);
    const places = business.location as { '@type': string; name?: string }[];
    expect(places.map((p) => p['@type'])).toEqual(['Place', 'Place']);
    expect(places[1]?.name).toBe('Równowaga');
    const offers = (business.hasOfferCatalog as { itemListElement: Record<string, unknown>[] }).itemListElement;
    expect(offers).toHaveLength(3);
    expect(offers[2]).toMatchObject({ price: '1000.00', priceCurrency: 'PLN' });
    expect(business.employee).toEqual({ '@id': person['@id'] });
    expect(person.worksFor).toEqual({ '@id': business['@id'] });
    expect(person.alumniOf).toEqual({ '@type': 'CollegeOrUniversity', name: 'Katolicki Uniwersytet Lubelski' });
    expect(person.memberOf).toMatchObject({ '@type': 'Organization', name: 'Polskie Towarzystwo Terapii Poznawczej i Behawioralnej' });
    expect(business['@id']).toMatch(/^\/#/);
    expect(business).not.toHaveProperty('url');
    expect(person).not.toHaveProperty('image');
  });

  it('computes the ADHD service name and its price from the Diagnoza ADHD section', () => {
    withoutDomain();
    const offers = (graph()[0]?.hasOfferCatalog as { itemListElement: Record<string, unknown>[] }).itemListElement;
    expect(offers.map((offer) => (offer.itemOffered as { name: string }).name)).toEqual([
      'Psychoterapia poznawczo-behawioralna online i w Lublinie',
      'Konsultacje psychologiczne',
      'Diagnoza ADHD u dorosłych – pakiet 5 spotkań',
    ]);
    expect(offers[2]).toMatchObject({ price: '1000.00', priceCurrency: 'PLN' });
  });

  it('follows a changed price and package size, with the noun that fits the number', async () => {
    withoutDomain();
    vi.resetModules();
    vi.doMock('@/content/content', async (importOriginal) => {
      const original = await importOriginal<typeof import('@/content/content')>();
      return { ...original, diagnozaAdhd: { ...original.diagnozaAdhd, cena: 1200, liczbaSpotkan: 3 } };
    });
    try {
      const fresh = await import('@/lib/structured-data');
      const [business] = fresh.structuredData()['@graph'] as unknown as Node[];
      const offers = (business?.hasOfferCatalog as { itemListElement: Record<string, unknown>[] }).itemListElement;
      expect(offers[2]).toMatchObject({
        price: '1200.00',
        itemOffered: { '@type': 'Service', name: 'Diagnoza ADHD u dorosłych – pakiet 3 spotkania' },
      });
    } finally {
      vi.doUnmock('@/content/content');
      vi.resetModules();
    }
  });

  it('leaves the ADHD service out while Diagnoza ADHD is hidden', async () => {
    withoutDomain();
    vi.resetModules();
    vi.doMock('@/content/content', async (importOriginal) => {
      const original = await importOriginal<typeof import('@/content/content')>();
      const { visibilityOf } = await import('@/content/visibility');
      const diagnozaAdhd = { ...original.diagnozaAdhd, wlaczony: false };
      const visibility = visibilityOf({ ...original, artykulyStrona: original.articlesPage, diagnozaAdhd }, original.articles.length);
      return { ...original, diagnozaAdhd, visibility };
    });
    try {
      const fresh = await import('@/lib/structured-data');
      const [business] = fresh.structuredData()['@graph'] as unknown as Node[];
      const offers = (business?.hasOfferCatalog as { itemListElement: Record<string, unknown>[] }).itemListElement;
      expect(offers.map((offer) => (offer.itemOffered as { name: string }).name)).toEqual([
        'Psychoterapia poznawczo-behawioralna online i w Lublinie',
        'Konsultacje psychologiczne',
      ]);
      expect(fresh.structuredDataJson()).not.toMatch(/ADHD|PLN/);
    } finally {
      vi.doUnmock('@/content/content');
      vi.resetModules();
    }
  });

  it('adds the website, addresses and images only with a domain, never a rating or review, and escapes <', () => {
    withoutDomain();
    expect(graph().map((n) => n['@type'])).toEqual(['LocalBusiness', 'Person']);
    withDomain();
    const nodes = graph();
    expect(nodes.map((n) => n['@type'])).toEqual(['LocalBusiness', 'Person', 'WebSite']);
    expect(nodes[2]).toMatchObject({ url: domain, inLanguage: 'pl' });
    expect(nodes[0]).toMatchObject({ url: domain, image: `${domain}/udostepnianie.jpg` });
    expect(nodes[1]?.image).toMatch(new RegExp(`^${domain}/img/foto/natalia-pisarek-`));
    const json = structuredDataJson();
    expect(json).not.toMatch(/aggregateRating|"review"|FAQPage/);
    expect(json).not.toContain('<');
    vi.spyOn(contact.email, 'text', 'get').mockReturnValue('</script>');
    expect(structuredDataJson()).toContain('\\u003c/script>');
    expect(JSON.parse(json)['@graph']).toHaveLength(3);
  });
});
