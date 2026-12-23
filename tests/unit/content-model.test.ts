import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { documents, findDuplicateIds, isBlankBlocks, isBlankText, isReservedId, topics, type Block, type Field } from '@/content/model';
import { contentSchema, parseContent } from '@/content/schema';
import { packageNoun, scoringCardsHref } from '@/content/shared';

// A valid value for every field of the model, so each test changes one thing and sees it refused.

function block(text: string, marks: string[] = []): Block {
  return { _type: 'block', style: 'normal', markDefs: [], children: [{ _type: 'span', text, marks }] };
}

function sample(field: Field, index = 0): unknown {
  switch (field.kind) {
    case 'obiekt':
      return Object.fromEntries(field.fields.map((f) => [f.name, sample(f, index)]));
    case 'lista':
      return [0, 1].map((i) => (typeof field.item === 'string' ? sample({ name: 'x', title: 'x', kind: field.item }, i) : sampleObject(field.item.fields, i)));
    case 'tekst':
    case 'akapit':
      return 'Tekst';
    case 'akcent':
    case 'wiersz':
      return [block('Tekst')];
    case 'opis':
    case 'dokument':
      return [block('Akapit')];
    case 'liczba':
      return field.min ?? 1;
    case 'adres':
      return 'https://example.pl/';
    case 'pdf':
      return { url: 'file:///materialy/plik.pdf' };
    case 'id':
      return `id-${index}`;
    case 'data':
      return '2025-12-03';
    case 'temat':
      return topics[0];
  }
}

function sampleObject(fields: readonly Field[], index = 0): Record<string, unknown> {
  return Object.fromEntries(fields.map((f) => [f.name, sample(f, index)]));
}

/** Content made from the model, as plain data the tests may change. */
function content(): Record<string, Record<string, unknown>> {
  return Object.fromEntries(documents.map((d) => [d.type, sampleObject(d.fields)]));
}

function problem(data: unknown): string {
  try {
    parseContent(data);
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error('the content was accepted');
}

describe('content schema', () => {
  it('accepts content built from the model', () => {
    expect(contentSchema.safeParse(content()).success).toBe(true);
  });

  it('names the document, the field and the rule of a missing required text', () => {
    const data = content();
    delete data.diagnozaAdhd!.nadtytul;
    expect(problem(data)).toMatch(/"diagnozaAdhd".*"nadtytul".*Nadtytuł.*missing/);

    data.diagnozaAdhd!.nadtytul = '   ';
    expect(problem(data)).toMatch(/"nadtytul".*empty/);
  });

  it('refuses a price that is not a whole number or out of range', () => {
    const data = content();
    data.diagnozaAdhd!.cena = 1000.5;
    expect(problem(data)).toMatch(/"cena".*whole number/);
    data.diagnozaAdhd!.cena = '1000';
    expect(problem(data)).toMatch(/"cena".*number/);
    data.diagnozaAdhd!.cena = 0;
    expect(problem(data)).toMatch(/"cena".*at least 1/);
  });

  it('refuses a mark, a style or a second block the field does not allow', () => {
    const data = content();
    data.diagnozaAdhd!.naglowek = [block('Diagnoza ', ['strong'])];
    expect(problem(data)).toMatch(/"naglowek.*mark "strong"/);

    data.diagnozaAdhd!.naglowek = [{ ...block('Diagnoza'), style: 'h2' }];
    expect(problem(data)).toMatch(/"naglowek/);

    data.diagnozaAdhd!.naglowek = [block('Jeden'), block('Dwa')];
    expect(problem(data)).toMatch(/"naglowek/);

    data.diagnozaAdhd!.naglowek = [{ ...block('Diagnoza ADHD '), children: [{ _type: 'span', text: 'Diagnoza ADHD ', marks: [] }, { _type: 'span', text: 'u dorosłych', marks: ['em'] }] }];
    data.diagnozaAdhd!.opis = [{ ...block('Punkt'), listItem: 'bullet' }];
    expect(problem(data)).toMatch(/"opis.*list/);

    // A link mark must point at a link of its own block.
    data.diagnozaAdhd!.opis = [block('Bez linku', ['k1'])];
    expect(problem(data)).toMatch(/"opis.*mark "k1"/);
    data.diagnozaAdhd!.opis = [{ ...block('Link', ['k1']), markDefs: [{ _type: 'link', _key: 'k1', href: '#kontakt' }] }];
    expect(contentSchema.safeParse(data).success).toBe(true);
  });

  it('refuses unknown tokens, {usługa e-mail} outside "Z formularzem" and {e-mail} in a link', () => {
    const data = content();
    data.terminy!.opis = [block('Sesja trwa {czas}.')];
    expect(problem(data)).toMatch(/"terminy".*"opis.*\{czas\}/);

    data.terminy!.opis = [block('Sesja trwa {długość sesji}. Od {od roku} roku.')];
    expect(contentSchema.safeParse(data).success).toBe(true);

    data.prywatnosc!.bezFormularza = [block('Wysyła usługa {usługa e-mail}.')];
    expect(problem(data)).toMatch(/"bezFormularza.*\{usługa e-mail\}/);
    data.prywatnosc!.bezFormularza = [block('Napisz na {e-mail}.')];
    data.prywatnosc!.zFormularzem = [block('Wysyła usługa {usługa e-mail}.')];
    expect(contentSchema.safeParse(data).success).toBe(true);

    data.prywatnosc!.bezFormularza = [{ ...block('{e-mail}', ['k1']), markDefs: [{ _type: 'link', _key: 'k1', href: '#kontakt' }] }];
    expect(problem(data)).toMatch(/"bezFormularza.*\{e-mail\}/);

    // A token split by formatting would show as plain text.
    data.prywatnosc!.bezFormularza = [{ ...block('{e-'), children: [{ _type: 'span', text: '{e-', marks: [] }, { _type: 'span', text: 'mail}', marks: ['strong'] }] }];
    expect(problem(data)).toMatch(/"bezFormularza/);
  });

  it('refuses duplicate questionnaire ids', () => {
    expect(findDuplicateIds(['asrs', 'aq', 'asrs', undefined, 'aq'])).toEqual(['asrs', 'aq']);
    expect(findDuplicateIds(['asrs', 'aq'])).toEqual([]);

    const data = content();
    const list = data.kwestionariusze!.kwestionariusze as Record<string, unknown>[];
    list[1]!.identyfikator = list[0]!.identyfikator;
    expect(problem(data)).toMatch(/"kwestionariusze".*id-0/);
  });

  it('refuses a questionnaire id that would take the scoring cards’ file name', () => {
    expect(isReservedId('punktacja')).toBe(true);
    expect(isReservedId('punktacja-2')).toBe(false);
    expect(scoringCardsHref).toBe('/materialy/punktacja.pdf');

    const data = content();
    (data.kwestionariusze!.kwestionariusze as Record<string, unknown>[])[0]!.identyfikator = 'punktacja';
    expect(problem(data)).toMatch(/"kwestionariusze\[0\]\.identyfikator".*"punktacja".*scoring cards/);
  });

  it('refuses formatted text whose blocks hold only spaces', () => {
    expect(isBlankText('  \n ')).toBe(true);
    expect(isBlankText(' a ')).toBe(false);
    expect(isBlankBlocks([])).toBe(true);
    expect(isBlankBlocks([block(' '), block('')])).toBe(true);
    expect(isBlankBlocks([block(' '), block('Tekst')])).toBe(false);
    // The Studio passes its own loose values.
    expect(isBlankBlocks([{ children: [{ text: undefined }] }, {}])).toBe(true);

    const data = content();
    data.terminy!.opis = [block('   '), block('')];
    expect(problem(data)).toMatch(/"terminy".*"opis".*empty/);
    data.terminy!.opis = [block(' '), block('Akapit')];
    expect(contentSchema.safeParse(data).success).toBe(true);
    // An optional text too may not be only spaces.
    (data.daneKontaktowe!.gabinet1 as Record<string, unknown>).nazwa = '  ';
    expect(problem(data)).toMatch(/"gabinet1\.nazwa".*empty/);
  });
});

describe('packageNoun', () => {
  it('picks the Polish plural form of "spotkanie"', () => {
    expect(packageNoun(1)).toBe('spotkanie');
    expect(packageNoun(3)).toBe('spotkania');
    expect(packageNoun(5)).toBe('spotkań');
    expect(packageNoun(12)).toBe('spotkań');
    expect(packageNoun(22)).toBe('spotkania');
  });
});

describe('module boundaries', () => {
  const source = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

  it('keeps model.ts and origin.ts free of imports, and next.config.ts off site.ts', () => {
    expect(source('src/content/model.ts')).not.toMatch(/^\s*import\b/m);
    expect(source('src/lib/origin.ts')).not.toMatch(/^\s*import\b/m);
    expect(source('next.config.ts')).not.toMatch(/lib\/site/);
    expect(source('next.config.ts')).toMatch(/from '\.\/src\/lib\/origin\.ts'/);
  });
});
