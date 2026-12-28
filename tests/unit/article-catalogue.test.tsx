import type { ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ArticlesPage from '@/app/artykuly/page';
import { ArticleCatalogue } from '@/articles/article-catalogue';
import { articles, usedTopics } from '@/content/content';
import { LatestArticles } from '@/sections/latest-articles';

// There is no DOM here. To press the filter's buttons, the component is called as a function with
// its two hooks replaced by these: it counts as hydrated, and its state lives in `hooks.state`.
const hooks = vi.hoisted(() => ({ on: false, state: undefined as unknown }));

vi.mock('react', async (importOriginal) => {
  const react = await importOriginal<typeof import('react')>();
  return {
    ...react,
    useSyncExternalStore: (...args: Parameters<typeof react.useSyncExternalStore>) =>
      hooks.on ? args[1]() : react.useSyncExternalStore(...args),
    useState: (initial: unknown) => {
      if (!hooks.on) return react.useState(initial);
      hooks.state ??= typeof initial === 'function' ? (initial as () => unknown)() : initial;
      return [
        hooks.state,
        (next: unknown) => {
          hooks.state = typeof next === 'function' ? (next as (old: unknown) => unknown)(hooks.state) : next;
        },
      ];
    },
  };
});

const items = [
  { id: 'a', topics: ['Sen'], card: <p>Karta A</p> },
  { id: 'b', topics: ['ADHD', 'Diagnoza'], card: <p>Karta B</p> },
  { id: 'c', topics: ['Lęk i stres'], card: <p>Karta C</p> },
];
const topics = ['Lęk i stres', 'ADHD', 'Diagnoza', 'Sen'];

type Button = ReactElement<{ children: string; onClick: () => void }>;

/** The buttons of the catalogue as it is now. */
function buttons(node: ReactNode): Button[] {
  if (Array.isArray(node)) return node.flatMap(buttons);
  if (!node || typeof node !== 'object' || !('props' in node)) return [];
  const element = node as ReactElement<{ children?: ReactNode }>;
  return element.type === 'button' ? [element as Button] : buttons(element.props.children);
}

function live() {
  hooks.on = true;
  const tree = () => ArticleCatalogue({ topics, items });
  const run = <T,>(work: () => T) => {
    hooks.on = true;
    try {
      return work();
    } finally {
      hooks.on = false;
    }
  };
  hooks.on = false;
  return {
    press: (name: string) => run(() => buttons(tree()).find((button) => button.props.children === name)?.props.onClick()),
    html: () => renderToStaticMarkup(run(tree)),
  };
}

const shown = (html: string) => [...html.matchAll(/<div[^>]*?( hidden="")?><p>(Karta \w)<\/p>/g)].filter((m) => !m[1]).map((m) => m[2]);
const pressed = (html: string) => [...html.matchAll(/aria-pressed="true"[^>]*>([^<]*)</g)].map((m) => m[1]);
// Card titles at one heading level: 2 on the list, under its h1; 3 in the teaser, under the section's h2.
const headings = (html: string, level: 2 | 3) => [...html.matchAll(new RegExp(`<h${level}[^>]*><a [^>]*>([^<]*)<`, 'g'))].map((m) => m[1]);

beforeEach(() => {
  hooks.state = undefined;
});

describe('article filter', () => {
  it('shows the articles with any of the topics that are on, and counts them', () => {
    const catalogue = live();
    catalogue.press('Sen');
    catalogue.press('ADHD');
    const html = catalogue.html();

    expect(shown(html)).toEqual(['Karta A', 'Karta B']);
    expect(pressed(html)).toEqual(['ADHD', 'Sen']);
    expect(html).toContain('aria-live="polite">Widoczne artykuły — 2 z 3<');
    catalogue.press('Sen');
    expect(shown(catalogue.html())).toEqual(['Karta B']);
  });

  it('has Wszystkie pressed when nothing is chosen, and pressing it clears the choice', () => {
    const catalogue = live();
    expect(pressed(catalogue.html())).toEqual(['Wszystkie']);
    catalogue.press('Sen');
    expect(pressed(catalogue.html())).toEqual(['Sen']);
    catalogue.press('Wszystkie');

    const html = catalogue.html();
    expect(pressed(html)).toEqual(['Wszystkie']);
    expect(shown(html)).toEqual(['Karta A', 'Karta B', 'Karta C']);
  });

  it('delivers hidden buttons, an empty count and every card', () => {
    const html = renderToStaticMarkup(<ArticleCatalogue topics={topics} items={items} />);

    expect(html).toMatch(/<div[^>]*role="group" aria-label="Filtruj według tematu" hidden="">/);
    expect(html).toContain('aria-live="polite"></p>');
    expect(shown(html)).toEqual(['Karta A', 'Karta B', 'Karta C']);
  });
});

describe('list page and home teaser', () => {
  it('offers a button only for the topics an article uses', () => {
    const html = renderToStaticMarkup(<ArticlesPage />);
    const names = [...html.matchAll(/<button[^>]*>([^<]*)</g)].map((m) => m[1]).filter((name) => name !== '');

    expect(names).toEqual(['Wszystkie', ...usedTopics]);
  });

  it('renders the cards newest first, each with its cover and a named Czytaj link', () => {
    const html = renderToStaticMarkup(<ArticlesPage />);
    const newestFirst = [...articles].sort((a, b) => b.data.localeCompare(a.data));
    const first = newestFirst[0] as (typeof articles)[number];

    expect(headings(html, 2)).toEqual(newestFirst.map((article) => article.tytul));
    expect(headings(html, 3)).toEqual([]);
    expect(html).toContain(`${first.okladka.files[0]?.file} ${first.okladka.files[0]?.width}w`);
    expect(html).toContain(`alt="${first.opisOkladki}"`);
    expect(html).toContain('loading="lazy"');
    expect(html).toContain(`href="/artykuly/${first.adres}" aria-label="Czytaj: ${first.tytul}"`);
    expect(html).toMatch(/href="\/#terminy">Umów wizytę/);
  });

  it('is not found without articles, and the teaser is left out', async () => {
    vi.resetModules();
    vi.doMock('@/content/content', async (importOriginal) => {
      const original = await importOriginal<typeof import('@/content/content')>();
      const { visibilityOf } = await import('@/content/visibility');
      return { ...original, articles: [], visibility: visibilityOf({ ...original, artykulyStrona: original.articlesPage }, 0) };
    });
    try {
      const { default: EmptyList } = await import('@/app/artykuly/page');
      const { LatestArticles: EmptyTeaser } = await import('@/sections/latest-articles');
      expect(() => renderToStaticMarkup(<EmptyList />)).toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
      expect(renderToStaticMarkup(<EmptyTeaser />)).toBe('');
    } finally {
      vi.doUnmock('@/content/content');
      vi.resetModules();
    }
  });

  it('shows the three newest articles in the teaser', () => {
    const html = renderToStaticMarkup(<LatestArticles />);

    expect(headings(html, 3)).toEqual(articles.slice(0, 3).map((article) => article.tytul));
    expect(headings(html, 2)).toEqual([]);
    expect(html).toContain('id="artykuly"');
    expect(html).toMatch(/href="\/artykuly">Wszystkie artykuły/);
  });
});
