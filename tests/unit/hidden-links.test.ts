import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isHiddenHref, visibilityOf, type Visibility } from '@/content/visibility';

const allShown = visibilityOf({}, 1);
const without = (part: keyof Visibility): Visibility => ({ ...allShown, [part]: false });

describe('isHiddenHref', () => {
  it.each([
    ['poznajmy', 'cytat'],
    ['o-mnie', 'oMnie'],
    ['wsparcie', 'jakPomagam'],
    ['adhd', 'diagnozaAdhd'],
    ['opinie', 'opinie'],
    ['artykuly', 'zajawkaArtykulow'],
    ['faq', 'faq'],
    ['terminy', 'terminy'],
  ] as const)('hides #%s and /#%s with %s', (id, part) => {
    for (const href of [`#${id}`, `/#${id}`]) {
      expect(isHiddenHref(href, without(part)), href).toBe(true);
      expect(isHiddenHref(href, allShown), href).toBe(false);
    }
  });

  it.each([
    ['/artykuly', 'artykuly'],
    ['/dla-pacjenta', 'dlaPacjenta'],
    ['/regulamin', 'regulamin'],
  ] as const)('hides the page %s with %s, whatever follows its address', (path, part) => {
    for (const href of [path, `${path}/`, `${path}#`, `${path}?`, `${path}/?temat=ADHD`, `${path}#czesc`]) {
      expect(isHiddenHref(href, without(part)), href).toBe(true);
      expect(isHiddenHref(href, allShown), href).toBe(false);
    }
  });

  it('hides every article with the articles', () => {
    expect(isHiddenHref('/artykuly/sen-a-stres', without('artykuly'))).toBe(true);
    expect(isHiddenHref('/artykuly/sen-a-stres', allShown)).toBe(false);
  });

  it('never hides #kontakt, /prywatnosc or an address outside the switched parts', () => {
    const nothingShown = Object.fromEntries(Object.keys(allShown).map((part) => [part, false])) as Visibility;
    for (const href of ['#kontakt', '/#kontakt', '/prywatnosc', '/', '/regulaminy', '#constructor', 'https://example.com/regulamin', 'mailto:a@example.com']) {
      expect(isHiddenHref(href, nothingShown), href).toBe(false);
    }
  });
});

/**
 * Each switch as Natalia stores it, with the addresses that must disappear with it. The patterns are
 * written out here, not taken from isHiddenHref, so the crawl does not check the code with itself.
 */
const parts: Record<string, { document: string; field: string; address: RegExp }> = {
  cytat: { document: 'cytat', field: 'wlaczony', address: /^\/?#poznajmy$/ },
  oMnie: { document: 'oMnie', field: 'wlaczony', address: /^\/?#o-mnie$/ },
  jakPomagam: { document: 'jakPomagam', field: 'wlaczony', address: /^\/?#wsparcie$/ },
  diagnozaAdhd: { document: 'diagnozaAdhd', field: 'wlaczony', address: /^\/?#adhd$/ },
  opinie: { document: 'opinieNaglowek', field: 'wlaczony', address: /^\/?#opinie$/ },
  faq: { document: 'faqNaglowek', field: 'wlaczony', address: /^\/?#faq$/ },
  terminy: { document: 'terminy', field: 'wlaczony', address: /^\/?#terminy$/ },
  zajawka: { document: 'artykulyStrona', field: 'zajawkaWlaczona', address: /^\/?#artykuly$/ },
  dlaPacjenta: { document: 'dlaPacjenta', field: 'wlaczony', address: /^\/dla-pacjenta/ },
  artykuly: { document: 'artykulyStrona', field: 'wlaczony', address: /^(\/artykuly|\/?#artykuly$)/ },
  regulamin: { document: 'regulamin', field: 'wlaczony', address: /^\/regulamin/ },
};

/**
 * Every page the site serves with these parts off, rendered from the content as the build computes it.
 * The terms page is on unless it is one of them: the seed has it off.
 */
async function siteWithout(off: readonly string[]): Promise<Map<string, string>> {
  // A mocked module keeps its first answer: drop it, or a second call would render the first call's switches.
  vi.doUnmock('@/content/content.generated.json');
  vi.resetModules();
  vi.doMock('@/content/content.generated.json', async (importOriginal) => {
    const original = (await importOriginal<{ default: Record<string, Record<string, unknown>> }>()).default;
    const changed = { ...original, regulamin: { ...original.regulamin, wlaczony: true } } as Record<string, Record<string, unknown>>;
    for (const name of off) {
      const { document, field } = parts[name]!;
      changed[document] = { ...changed[document], [field]: false };
    }
    return { default: changed };
  });
  const [{ visibility, articles }, home, privacy, missing, patient, list, article, terms] = await Promise.all([
    import('@/content/content'),
    import('@/app/page'),
    import('@/app/prywatnosc/page'),
    import('@/app/not-found'),
    import('@/app/dla-pacjenta/page'),
    import('@/app/artykuly/page'),
    import('@/app/artykuly/[slug]/page'),
    import('@/app/regulamin/page'),
  ]);
  // Guards the crawl: the content under test really has these parts off.
  for (const name of off) expect(visibility[name === 'zajawka' ? 'zajawkaArtykulow' : (name as keyof Visibility)], name).toBe(false);
  const pages = new Map<string, string>();
  for (const [path, Page] of [['/', home.default], ['/prywatnosc', privacy.default], ['/404', missing.default]] as const) {
    pages.set(path, renderToStaticMarkup(createElement(Page)));
  }
  if (visibility.dlaPacjenta) pages.set('/dla-pacjenta', renderToStaticMarkup(createElement(patient.default)));
  if (visibility.regulamin) pages.set('/regulamin', renderToStaticMarkup(createElement(terms.default)));
  if (visibility.artykuly) {
    pages.set('/artykuly', renderToStaticMarkup(createElement(list.default)));
    for (const { adres } of articles) {
      pages.set(`/artykuly/${adres}`, renderToStaticMarkup(await article.default({ params: Promise.resolve({ slug: adres }) })));
    }
  }
  return pages;
}

/** The addresses of the page's links; the preload and stylesheet `link` elements are not links. */
const hrefsOf = (html: string) => [...html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)].map((match) => match[1]!);

/** Links that lead to one of these parts, and home page anchors without their section. */
function deadLinks(pages: Map<string, string>, off: readonly string[]): string[] {
  const home = pages.get('/')!;
  const ids = new Set([...home.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
  return [...pages].flatMap(([path, html]) =>
    hrefsOf(html)
      .filter((href) => {
        // `#start` is the top of the document, which needs no element.
        const anchor = path === '/' ? /^\/?#(.+)$/.exec(href)?.[1] : /^\/#(.+)$/.exec(href)?.[1];
        return off.some((name) => parts[name]!.address.test(href)) || (anchor !== undefined && anchor !== 'start' && !ids.has(anchor));
      })
      .map((href) => `${path} -> ${href}`),
  );
}

describe('every page, with parts switched off', { timeout: 30_000 }, () => {
  afterEach(() => {
    vi.doUnmock('@/content/content.generated.json');
    vi.resetModules();
  });

  it('links every switchable part somewhere while all are shown, so the checks below have links to lose', async () => {
    const hrefs = [...(await siteWithout([])).values()].flatMap(hrefsOf);
    // The teaser's section has no link of its own: nothing but a text in the Studio could lead to it.
    for (const [name, { address }] of Object.entries(parts).filter(([part]) => part !== 'zajawka')) {
      expect(hrefs.some((href) => address.test(href)), name).toBe(true);
    }
  });

  it('has no link to a hidden part with every switch off', async () => {
    const off = Object.keys(parts);
    const pages = await siteWithout(off);
    expect([...pages.keys()]).toEqual(['/', '/prywatnosc', '/404']);
    expect(deadLinks(pages, off)).toEqual([]);
  });

  it('has no link to the hidden part with any one switch off', async () => {
    for (const name of Object.keys(parts)) {
      expect(deadLinks(await siteWithout([name]), [name]), name).toEqual([]);
    }
  });
});
