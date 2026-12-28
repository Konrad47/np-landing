import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ArticleMeta } from '@/articles/article-meta';
import { SiteHeader } from '@/components/site-header';
import { menuLinksFor } from '@/content/navigation';
import { visibilityOf } from '@/content/visibility';

/** The words of the links in order; the brand is the first one. */
const linkTexts = (html: string) => [...html.matchAll(/<a [^>]*>(.*?)<\/a>/g)].map((m) => (m[1] ?? '').replace(/<[^>]*>/g, '').trim());

/** The footer of one variant, loaded afresh with the given number of published articles. */
async function footer(variant: 'full' | 'short', articleCount: number) {
  vi.resetModules();
  vi.doMock('@/content/content', async (importOriginal) => {
    const original = await importOriginal<typeof import('@/content/content')>();
    return { ...original, visibility: visibilityOf({ ...original, artykulyStrona: original.articlesPage }, articleCount) };
  });
  const { SiteFooter: Fresh } = await import('@/components/site-footer');
  return linkTexts(renderToStaticMarkup(<Fresh variant={variant} />));
}

afterEach(() => {
  vi.doUnmock('@/content/content');
  vi.resetModules();
});

describe('links to the articles', () => {
  it('puts Artykuły after Dla pacjenta in the menu only when there are articles', () => {
    const menu = (articleCount: number) => menuLinksFor(visibilityOf({}, articleCount));
    const texts = (articleCount: number) => menu(articleCount).map((link) => link.text);
    expect(texts(1)).toEqual(['O mnie', 'Jak pomagam', 'Diagnoza ADHD', 'Opinie', 'Dla pacjenta', 'Artykuły', 'FAQ']);
    expect(texts(0)).toEqual(['O mnie', 'Jak pomagam', 'Diagnoza ADHD', 'Opinie', 'Dla pacjenta', 'FAQ']);
    expect(renderToStaticMarkup(<SiteHeader menu={menu(1)} />)).toContain('<a href="/artykuly">Artykuły</a>');
    expect(renderToStaticMarkup(<SiteHeader menu={menu(0)} />)).not.toContain('artykuly');
  });

  it('orders both footers with the link, and leaves it out without articles', async () => {
    const instagram = (await footer('full', 0))[2] as string;
    expect(await footer('full', 1)).toEqual(['Natalia Pisarek', 'Dla pacjenta', 'Artykuły', instagram, 'Polityka prywatności', 'Wróć na górę']);
    expect(await footer('full', 0)).toEqual(['Natalia Pisarek', 'Dla pacjenta', instagram, 'Polityka prywatności', 'Wróć na górę']);
    expect(await footer('short', 1)).toEqual(['Natalia Pisarek', instagram, 'Artykuły', 'Polityka prywatności', 'Kontakt']);
    expect(await footer('short', 0)).toEqual(['Natalia Pisarek', instagram, 'Polityka prywatności', 'Kontakt']);
  });

  it('shows the date in Polish and the topics in the order they were picked', () => {
    const html = renderToStaticMarkup(<ArticleMeta date="2026-12-03" topics={['Sen', 'ADHD']} className="meta" />);
    expect(html).toBe('<div class="meta"><time dateTime="2026-12-03">3 grudnia 2026</time><ul><li>Sen</li><li>ADHD</li></ul></div>');
  });
});
