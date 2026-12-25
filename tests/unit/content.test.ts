import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as content from '@/content/content';
import generated from '@/content/content.generated.json';
import { documentTypes } from '@/content/model';
import { reviews } from '@/content/reviews';
import { scales, topics } from '@/content/scales';
import { pdfHref, polishDate, scoringCardsHref } from '@/content/shared';
import oldTexts from '../fixtures/old-texts.json';

describe('content data', () => {
  it('holds the 15 old reviews, word for word and in the old order', () => {
    const shown = reviews.flatMap(({ text, dateText }) => [text, '★★★★★', dateText]);
    expect(reviews).toHaveLength(15);
    expect(shown).toEqual(oldTexts.home.opinie.slice(1, -1));

    expect(polishDate('2025-12-03')).toBe('3 grudnia 2025');
    expect(reviews.map(({ date }) => polishDate(date))).toEqual(reviews.map(({ dateText }) => dateText));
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

  it('offers 11 different PDF files that exist, and the filters in order of first appearance', () => {
    expect(content.source).toBe('snapshot');
    const downloads = [scoringCardsHref, ...scales.map(pdfHref)];
    expect(new Set(downloads).size).toBe(11);
    for (const href of downloads) {
      expect(href).toMatch(/^\/materialy\/[a-z0-9-]+\.pdf$/);
      expect(existsSync(new URL(`../../public${href}`, import.meta.url)), href).toBe(true);
    }
    expect(topics).toEqual(['Wszystkie', 'ADHD i autyzm', 'Nastrój i emocje', 'Lęk i stres', 'Substancje i hazard']);
  });

  it('fills every token once where the content is loaded, and leaves ids, addresses, PDFs and numbers as they are', () => {
    const strings = (value: unknown, path: string): [string, string][] =>
      typeof value === 'string'
        ? [[path, value]]
        : Array.isArray(value)
          ? value.flatMap((item, i) => strings(item, `${path}[${i}]`))
          : value && typeof value === 'object'
            ? Object.entries(value).flatMap(([key, item]) => strings(item, `${path}.${key}`))
            : [];
    const docs = Object.fromEntries(documentTypes.map((type) => [type, (content as Record<string, unknown>)[type === 'artykulyStrona' ? 'articlesPage' : type]]));
    expect(Object.values(docs)).not.toContain(undefined);
    // Without an email service the policy with the form keeps `{usługa e-mail}`: the page never shows it then.
    const left = strings(docs, '').filter(([path, text]) => /[{}]/.test(text) && !path.startsWith('.prywatnosc.zFormularzem'));
    expect(left).toEqual([]);
    expect(strings(generated.terminy, '').some(([, text]) => text.includes('{'))).toBe(true);

    expect(content.kwestionariusze).toEqual({
      ...content.kwestionariusze,
      kwestionariusze: generated.kwestionariusze.kwestionariusze.map((item, i) => ({
        ...content.kwestionariusze.kwestionariusze[i],
        identyfikator: item.identyfikator,
        plikPdf: item.plikPdf,
        temat: item.temat,
        ...(item.linki ? { linki: item.linki.map((link, j) => ({ ...content.kwestionariusze.kwestionariusze[i]?.linki?.[j], adres: link.adres })) } : {}),
      })),
      kartyPunktacji: generated.kwestionariusze.kartyPunktacji,
    });
    expect(content.daneKontaktowe.odRoku).toBe(generated.daneKontaktowe.odRoku);
    expect(content.daneKontaktowe.gabinet1.linkDoMapy).toBe(generated.daneKontaktowe.gabinet1.linkDoMapy);
    expect([content.diagnozaAdhd.cena, content.diagnozaAdhd.liczbaSpotkan]).toEqual([generated.diagnozaAdhd.cena, generated.diagnozaAdhd.liczbaSpotkan]);
    expect(content.opinie.opinie.map(({ data }) => data)).toEqual(generated.opinie.opinie.map(({ data }) => data));
  });

  it('leaves no token in any article', () => {
    expect(content.articles).toHaveLength(4);
    const texts: string[] = [];
    JSON.stringify(content.articles, (_key, value: unknown) => {
      if (typeof value === 'string') texts.push(value);
      return value;
    });
    expect(texts.filter((text) => /[{}]/.test(text))).toEqual([]);
  });

  it('gives every article only topics from the topic list', () => {
    expect(content.articles).toHaveLength(4);
    const names = generated.articleTopics.map((t) => t.nazwa);
    for (const { adres, tematy } of content.articles) {
      expect(tematy.length, adres).toBeGreaterThan(0);
      expect(names, adres).toEqual(expect.arrayContaining([...tematy]));
    }
  });

  it('has the cover files of every article, as the snapshot step wrote them', () => {
    expect(content.articles).toHaveLength(4);
    for (const { adres, okladka } of content.articles) {
      for (const href of [...okladka.files.map(({ file }) => file), okladka.sharing.file]) {
        expect(href, adres).toMatch(/^\/img\/artykuly\/[a-z0-9-]+\.(webp|jpg)$/);
        expect(existsSync(new URL(`../../public${href}`, import.meta.url)), href).toBe(true);
      }
    }
  });
});
