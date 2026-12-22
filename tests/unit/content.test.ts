import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { reviews } from '@/content/reviews';
import { bundles, pdfHref, scales, topics } from '@/content/scales';
import oldTexts from '../fixtures/old-texts.json';

describe('content data', () => {
  it('holds the 15 old reviews, word for word and in the old order', () => {
    const shown = reviews.flatMap(({ text, dateText }) => [text, '★★★★★', dateText]);
    expect(reviews).toHaveLength(15);
    expect(shown).toEqual(oldTexts.home.opinie.slice(1, -1));

    const inWords = new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    expect(reviews.map(({ date }) => inWords.format(new Date(date)))).toEqual(reviews.map(({ dateText }) => dateText));
  });

  it('holds the ten old scales, word for word, in the old order and with their old ids', () => {
    const shown = scales.map((scale) => [
      scale.id,
      [scale.name, scale.title, scale.scope, scale.description, scale.authors, ...scale.links.map(({ text }) => text), `${scale.pdf} (PDF)`],
    ]);
    const notScales = ['header', 'title', 'testy', 'end', 'footer'];
    expect(scales).toHaveLength(10);
    expect(shown).toEqual(Object.entries(oldTexts.patient).filter(([id]) => !notScales.includes(id)));
  });

  it('offers 12 different PDF files that exist, and the filters in order of first appearance', () => {
    const downloads = [...bundles.map(({ href }) => href), ...scales.map(pdfHref)];
    expect(new Set(downloads).size).toBe(12);
    for (const href of downloads) {
      expect(href).toMatch(/^\/materialy\/[a-z0-9-]+\.pdf$/);
      expect(existsSync(new URL(`../../public${href}`, import.meta.url)), href).toBe(true);
    }
    expect(topics).toEqual(['Wszystkie', 'ADHD i autyzm', 'Nastrój i emocje', 'Lęk i stres', 'Substancje i hazard']);
  });
});
