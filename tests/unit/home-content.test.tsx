import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { About } from '@/sections/about';
import { Adhd } from '@/sections/adhd';
import { Contact } from '@/sections/contact';
import { Hero } from '@/sections/hero';
import { textOf } from './text-of';

// Content that differs from the seed, as if Natalia had edited it. The generated file is replaced,
// not content.ts, so the tokens go through the same filling as the real build's content.
vi.mock('@/content/content.generated.json', async (importOriginal) => {
  const original = (await importOriginal<{ default: typeof import('@/content/content.generated.json') }>()).default;
  const span = (text: string, marks: string[] = []) => ({ _type: 'span' as const, text, marks });
  const block = (...children: ReturnType<typeof span>[]) => ({ _type: 'block' as const, style: 'normal' as const, children, markDefs: [] });
  return {
    default: {
      ...original,
      powitanie: { ...original.powitanie, naglowek: [block(span('Nowy '), span('nagłówek', ['em']))] },
      diagnozaAdhd: { ...original.diagnozaAdhd, cena: 1200, liczbaSpotkan: 3 },
      kontakt: { ...original.kontakt, uwaga: [block(span('Sesja trwa '), span('{długość sesji}', ['strong']), span('.'))] },
      liczby: { ...original.liczby, liczba3: { tekst: 'od {od roku} roku', podpis: 'sesje po {długość sesji}' } },
    },
  };
});

const html = (element: React.ReactElement) => renderToStaticMarkup(element);

describe('home page sections with edited content', () => {
  it('shows the edited price and the package noun that fits the number of meetings', () => {
    const lines = textOf(html(<Adhd />)).join(' ');
    expect(lines).toContain('Pakiet 3 spotkania z diagnozą');
    expect(html(<Adhd />)).toContain('<strong>1200 zł</strong>');
  });

  it('shows the edited heading with its accent', () => {
    expect(html(<Hero />)).toContain('<h1 id="tytul">Nowy <em>nagłówek</em></h1>');
  });

  it('puts the contact note inside <small> with no <p>, then a space and the privacy link', () => {
    expect(html(<Contact />)).toMatch(/<small[^>]*>Sesja trwa <strong>50 minut<\/strong>\. <a href="[^"]+">Jak przetwarzam dane\?<\/a><\/small>/);
  });

  it('fills the tokens of the figures under O mnie', () => {
    const about = html(<About />);
    expect(about).toContain('<dt>sesje po 50 minut</dt>');
    expect(about).toContain('<dd>od 2022 roku</dd>');
  });

  it('keeps the content out of the contact form: it imports no module that loads it', () => {
    const source = readFileSync(new URL('../../src/contact-form/contact-form.tsx', import.meta.url), 'utf8');
    const imports = [...source.matchAll(/^import\b[^;]*?from '([^']+)'/gm)].map((match) => match[1]);
    expect(imports.filter((path) => path?.startsWith('@/content/'))).toEqual(['@/content/navigation']);
  });
});
