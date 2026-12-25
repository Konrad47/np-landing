import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ArticleMeta } from '@/articles/article-meta';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { menuLinksFor } from '@/content/navigation';

/** The words of the links in order; the brand is the first one. */
const linkTexts = (html: string) => [...html.matchAll(/<a [^>]*>(.*?)<\/a>/g)].map((m) => (m[1] ?? '').replace(/<[^>]*>/g, '').trim());

describe('links to the articles', () => {
  it('puts Artykuły after Dla pacjenta in the menu only when there are articles', () => {
    const texts = (flag: boolean) => menuLinksFor(flag).map((link) => link.text);
    expect(texts(true)).toEqual(['O mnie', 'Jak pomagam', 'Diagnoza ADHD', 'Opinie', 'Dla pacjenta', 'Artykuły', 'FAQ']);
    expect(texts(false)).toEqual(['O mnie', 'Jak pomagam', 'Diagnoza ADHD', 'Opinie', 'Dla pacjenta', 'FAQ']);
    expect(renderToStaticMarkup(<SiteHeader hasArticles />)).toContain('<a href="/artykuly">Artykuły</a>');
    expect(renderToStaticMarkup(<SiteHeader hasArticles={false} />)).not.toContain('artykuly');
  });

  it('orders both footers with the link, and leaves it out without articles', () => {
    const full = (flag: boolean) => linkTexts(renderToStaticMarkup(<SiteFooter hasArticles={flag} />));
    const short = (flag: boolean) => linkTexts(renderToStaticMarkup(<SiteFooter variant="short" hasArticles={flag} />));
    const instagram = full(false)[2] as string;
    expect(full(true)).toEqual(['Natalia Pisarek', 'Dla pacjenta', 'Artykuły', instagram, 'Polityka prywatności', 'Wróć na górę']);
    expect(full(false)).toEqual(['Natalia Pisarek', 'Dla pacjenta', instagram, 'Polityka prywatności', 'Wróć na górę']);
    expect(short(true)).toEqual(['Natalia Pisarek', instagram, 'Artykuły', 'Polityka prywatności', 'Kontakt']);
    expect(short(false)).toEqual(['Natalia Pisarek', instagram, 'Polityka prywatności', 'Kontakt']);
  });

  it('shows the date in Polish and the topics in the order they were picked', () => {
    const html = renderToStaticMarkup(<ArticleMeta date="2026-12-03" topics={['Sen', 'ADHD']} className="meta" />);
    expect(html).toBe('<div class="meta"><time dateTime="2026-12-03">3 grudnia 2026</time><ul><li>Sen</li><li>ADHD</li></ul></div>');
  });
});
