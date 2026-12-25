import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ArticlePage, { dynamicParams, generateMetadata, generateStaticParams } from '@/app/artykuly/[slug]/page';
import NotFound from '@/app/not-found';
import PatientPage from '@/app/dla-pacjenta/page';
import { articles, articlesPage } from '@/content/content';
import { scales } from '@/content/scales';
import { pdfHref, polishDate, scoringCardsHref } from '@/content/shared';
import newTexts from '../fixtures/new-texts.json';
import oldTexts from '../fixtures/old-texts.json';
import { applyChanges, textOf } from './text-of';

const patient = oldTexts.patient;

describe('patient page and 404 page', () => {
  it('shows the old text of the patient page, apart from W8 and W9 and the footer link to the articles', () => {
    const old = [
      ...patient.header,
      ...patient.title,
      ...patient.testy,
      ...scales.flatMap((scale) => patient[scale.id as keyof typeof patient]),
      ...patient.end,
      // The short footer gains "Artykuły" before "Polityka prywatności" while an article is published (spec, Requirement 5).
      ...newTexts.articles.shortFooter,
    ];

    expect(textOf(renderToStaticMarkup(<PatientPage />))).toEqual(applyChanges(old, [newTexts.changes.W8, newTexts.changes.W9]));
  });

  it('shows the text of the 404 page from the spec, with its two links', () => {
    const html = renderToStaticMarkup(<NotFound />);
    const main = /<main[\s>][\s\S]*<\/main>/.exec(html)?.[0] ?? '';

    expect(textOf(main)).toEqual(newTexts.notFound);
    expect(main).toContain('<a class="button ');
    expect(main).toMatch(/href="\/">Strona główna<\/a>/);
    expect(main).toMatch(/href="\/#kontakt">Kontakt<\/a>/);
  });

  it('holds ten cards under their old ids and 11 downloads at their old addresses', () => {
    const html = renderToStaticMarkup(<PatientPage />);
    const ids = [...html.matchAll(/<article[^>]*? id="([^"]+)"/g)].map((match) => match[1]);
    const downloads = [...html.matchAll(/<a[^>]*? download=""[^>]*? href="([^"]+)"|<a[^>]*? href="([^"]+)"[^>]*? download=""/g)].map(
      (match) => match[1] ?? match[2],
    );

    expect(ids).toEqual(['asrs', 'aq', 'phq-9', 'mdq', 'itq', 'oci', 'bsl-23', 'lsas', 'dudit', 'pgsi']);
    expect(downloads).toEqual([
      scoringCardsHref,
      ...scales.flatMap((scale) => [...scale.links.map(() => undefined), pdfHref(scale)]).filter((href) => href !== undefined),
    ]);
    expect(downloads).toHaveLength(11);
    for (const href of downloads) expect(existsSync(join(process.cwd(), 'public', href ?? '')), href).toBe(true);
    // Every card is there, whole, and none is hidden in the delivered HTML.
    expect(html.match(/<article[^>]*? data-reveal(?:="[^"]*")?[ >]/g)).toHaveLength(10);
    expect(html).not.toMatch(/<article[^>]*? hidden=""/);
  });
});

describe('article page', () => {
  const domain = 'https://example.pl';
  const article = articles[0]!;
  const props = (slug: string) => ({ params: Promise.resolve({ slug }) });
  const render = async (slug: string) => renderToStaticMarkup(await ArticlePage(props(slug)));

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('shows the band, the eager wide cover, the lead, the body and the end block, in that order', async () => {
    const html = await render(article.adres);
    const main = /<main[\s>][\s\S]*<\/main>/.exec(html)?.[0] ?? '';
    const lines = textOf(main);

    expect(lines.slice(0, 3 + article.tematy.length)).toEqual(['Artykuły', article.tytul, polishDate(article.data), ...article.tematy]);
    expect(lines[3 + article.tematy.length]).toBe(article.wstep);
    expect(lines.slice(-3)).toEqual(['Wszystkie artykuły', articlesPage.zakonczenie, 'Umów wizytę']);
    expect(main.match(/href="\/artykuly"/g)).toHaveLength(2);
    expect(main).toContain('href="/#terminy"');
    // The body: a heading, a bullet list and a link, as the seed's first article has them.
    expect(main).toMatch(/<h2>[^<]+<\/h2>/);
    expect(main).toMatch(/<ul><li>/);
    expect(main).toContain('href="/dla-pacjenta"');

    const img = /<img [^>]*>/.exec(main)?.[0] ?? '';
    expect(img).toContain(`alt="${article.opisOkladki}"`);
    expect(img).toContain(`width="${article.okladka.width}" height="${article.okladka.height}"`);
    for (const { file, width } of article.okladka.files) expect(img).toContain(`${file} ${width}w`);
    expect(img).not.toContain('loading="lazy"');
    expect(main.indexOf('<h1')).toBeLessThan(main.indexOf('<img'));
    expect(main.indexOf('<img')).toBeLessThan(main.indexOf(article.wstep));
    // Short header and footer: no section menu, and the footer links to the list.
    expect(html).not.toContain('href="/#o-mnie"');
    expect(html.slice(html.indexOf('</main>'))).toContain('href="/artykuly"');
  });

  it('adds the BlogPosting data only with a domain', async () => {
    vi.stubEnv('SITE_URL', '');
    expect(await render(article.adres)).not.toContain('application/ld+json');
    vi.stubEnv('SITE_URL', domain);
    const json = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(await render(article.adres))?.[1] ?? '{}';
    expect(JSON.parse(json)).toMatchObject({
      '@type': 'BlogPosting',
      headline: article.tytul,
      datePublished: article.data,
      mainEntityOfPage: `${domain}/artykuly/${article.adres}`,
    });
  });

  it('prerenders every article address and no other, and none when nothing is published', async () => {
    expect(dynamicParams).toBe(false);
    expect(generateStaticParams()).toEqual(articles.map((a) => ({ slug: a.adres })));
    expect(generateStaticParams()).toHaveLength(4);

    vi.resetModules();
    vi.doMock('@/content/content', async (importOriginal) => ({ ...(await importOriginal<typeof import('@/content/content')>()), articles: [] }));
    try {
      const fresh = await import('@/app/artykuly/[slug]/page');
      expect(fresh.generateStaticParams()).toEqual([]);
    } finally {
      vi.doUnmock('@/content/content');
      vi.resetModules();
    }
  });

  it('describes the article for search and sharing: its title, intro, date and sharing picture', async () => {
    vi.stubEnv('SITE_URL', domain);
    const meta = await generateMetadata(props(article.adres));
    const { sharing } = article.okladka;

    expect(meta.title).toBe(article.tytul);
    expect(meta.description).toBe(article.wstep);
    expect(meta.alternates?.canonical).toBe(`${domain}/artykuly/${article.adres}`);
    expect(meta.robots).toEqual({ index: true, follow: true });
    expect(meta.openGraph).toMatchObject({
      type: 'article',
      publishedTime: article.data,
      url: `${domain}/artykuly/${article.adres}`,
      images: [{ url: domain + sharing.file, width: sharing.width, height: sharing.height, alt: article.opisOkladki }],
    });
    expect(sharing.file).toMatch(/\.jpg$/);
    expect(meta.twitter).toMatchObject({ card: 'summary_large_image', images: [{ url: domain + sharing.file, alt: article.opisOkladki }] });
  });

  it('answers an unknown address with the 404 page', async () => {
    await expect(ArticlePage(props('nie-ma'))).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK;404/);
    await expect(generateMetadata(props('nie-ma'))).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK;404/);
  });
});
