import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bookingHref, menuLinksFor } from '@/content/navigation';
import { visibilityOf, type Visibility } from '@/content/visibility';

const allShown: Visibility = {
  cytat: true,
  oMnie: true,
  jakPomagam: true,
  diagnozaAdhd: true,
  opinie: true,
  faq: true,
  terminy: true,
  dlaPacjenta: true,
  regulamin: true,
  artykuly: true,
  zajawkaArtykulow: true,
};

/** The documents with one switch, by the key of the map they decide. */
const switches = {
  cytat: 'cytat',
  oMnie: 'oMnie',
  jakPomagam: 'jakPomagam',
  diagnozaAdhd: 'diagnozaAdhd',
  opinie: 'opinieNaglowek',
  faq: 'faqNaglowek',
  terminy: 'terminy',
  dlaPacjenta: 'dlaPacjenta',
  regulamin: 'regulamin',
} as const;

/** The mockup's state: Opinie, FAQ, Terminy and Dla pacjenta off. */
const mockupState: Visibility = { ...allShown, opinie: false, faq: false, terminy: false, dlaPacjenta: false };

const importsOf = (file: string) =>
  [...readFileSync(new URL(`../../src/${file}`, import.meta.url), 'utf8').matchAll(/^import\b[^;]*?from '([^']+)'/gm)].map((match) => match[0]);

describe('visibilityOf', () => {
  it('shows every part whose switch is missing or on, and the articles while one is published', () => {
    expect(visibilityOf({}, 1)).toEqual(allShown);
    const on = Object.fromEntries(Object.values(switches).map((document) => [document, { wlaczony: true }]));
    expect(visibilityOf({ ...on, artykulyStrona: { wlaczony: true, zajawkaWlaczona: true } }, 4)).toEqual(allShown);
  });

  it.each(Object.entries(switches))('hides %s only when its switch is stored false', (key, document) => {
    expect(visibilityOf({ [document]: { wlaczony: false } }, 1)).toEqual({ ...allShown, [key]: false });
  });

  it('shows Artykuły only with an article and the switch not off, and the teaser only while Artykuły is shown', () => {
    expect(visibilityOf({}, 0)).toMatchObject({ artykuly: false, zajawkaArtykulow: false });
    expect(visibilityOf({ artykulyStrona: { wlaczony: false, zajawkaWlaczona: true } }, 3)).toMatchObject({ artykuly: false, zajawkaArtykulow: false });
    expect(visibilityOf({ artykulyStrona: { wlaczony: true, zajawkaWlaczona: false } }, 3)).toMatchObject({ artykuly: true, zajawkaArtykulow: false });
  });

  it('is a module constant of content.ts, computed once from the build’s content: the seed shows all but the terms', async () => {
    const first = await import('@/content/content');
    const again = await import('@/content/content');
    expect(typeof first.visibility).toBe('object');
    expect(again.visibility).toBe(first.visibility);
    expect(first.visibility).toEqual({ ...allShown, regulamin: false });
  });

  it('loads in next.config.ts and in the client header: visibility.ts imports nothing, navigation.ts only its type', () => {
    expect(importsOf('content/visibility.ts')).toEqual([]);
    expect(importsOf('content/navigation.ts')).toEqual(["import type { Visibility } from './visibility.ts'"]);
  });
});

describe('menu and booking links', () => {
  it('keeps today’s menu order and drops each hidden part', () => {
    const texts = (visibility: Visibility) => menuLinksFor(visibility).map((link) => link.text);
    expect(texts(allShown)).toEqual(['O mnie', 'Jak pomagam', 'Diagnoza ADHD', 'Opinie', 'Dla pacjenta', 'Artykuły', 'FAQ']);
    expect(menuLinksFor(mockupState)).toEqual([
      { text: 'O mnie', href: '#o-mnie' },
      { text: 'Jak pomagam', href: '#wsparcie' },
      { text: 'Diagnoza ADHD', href: '#adhd' },
      { text: 'Artykuły', href: '/artykuly' },
    ]);
    expect(texts({ ...allShown, oMnie: false, jakPomagam: false, diagnozaAdhd: false, artykuly: false })).toEqual(['Opinie', 'Dla pacjenta', 'FAQ']);
  });

  it('leads "Umów wizytę" to Terminy while it is shown, and to Kontakt otherwise', () => {
    expect(bookingHref(true, true)).toBe('#terminy');
    expect(bookingHref(true, false)).toBe('/#terminy');
    expect(bookingHref(false, true)).toBe('#kontakt');
    expect(bookingHref(false, false)).toBe('/#kontakt');
  });
});
