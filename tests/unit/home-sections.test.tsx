import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { InlineRichText } from '@/components/rich-text';
import { contact } from '@/content/contact';
import { liczby, opinie, opinieNaglowek, statItems } from '@/content/content';
import { reviews } from '@/content/reviews';
import HomePage from '@/app/page';
import { About } from '@/sections/about';
import { Adhd } from '@/sections/adhd';
import { Booking } from '@/sections/booking';
import { Contact } from '@/sections/contact';
import { Faq } from '@/sections/faq';
import { Hero } from '@/sections/hero';
import { Intro } from '@/sections/intro';
import { Reviews } from '@/sections/reviews';
import { Stats } from '@/sections/stats';
import { Support } from '@/sections/support';
import newTexts from '../fixtures/new-texts.json';
import oldTexts from '../fixtures/old-texts.json';
import { applyChanges, textOf } from './text-of';

const { W1, W2, W3, W4, W5, W6, W7 } = newTexts.changes;
const old = oldTexts.home;
const page = renderToStaticMarkup(<HomePage />);
const html = (element: React.ReactElement) => renderToStaticMarkup(element);
// What the home page gives the client components, which cannot read the content themselves.
const reviewsProps = {
  heading: <InlineRichText block={opinieNaglowek.naglowek[0]} />,
  reviews,
  allReviewsHref: contact.znanyLekarz.reviewsHref,
};

describe('home page sections', () => {
  it('has the eight old sections in the old order, the articles teaser between Opinie and FAQ, the skip link first and the content in main', () => {
    // React writes hints for the header's pictures first; in a real page they go to the head.
    const body = page.replace(/^(?:<link rel="preload"[^>]*>)+/, '');
    expect(body.startsWith('<a class="skip" href="#tresc">')).toBe(true);
    expect(page).toContain('<main id="tresc">');
    const ids = [...page.matchAll(/<section\b[^>]*?\sid="([^"]+)"/g)].map((match) => match[1]);
    expect(ids).toEqual(['poznajmy', 'o-mnie', 'wsparcie', 'adhd', 'opinie', 'artykuly', 'faq', 'terminy', 'kontakt']);
  });

  it('shows the old text of every section, with W1-W7 applied', () => {
    expect(textOf(html(<Hero />))).toEqual(old.hero);
    expect(textOf(html(<Intro />))).toEqual(old.poznajmy);
    expect(textOf(html(<About />))).toEqual(old['o-mnie']);
    expect(textOf(html(<Support />))).toEqual(old.wsparcie);
    expect(textOf(html(<Adhd />))).toEqual(old.adhd);
    expect(textOf(html(<Reviews {...reviewsProps} />))).toEqual(old.opinie);
    expect(textOf(html(<Faq />))).toEqual(applyChanges(old.faq, [W1]));
    expect(textOf(html(<Booking />))).toEqual(applyChanges(old.terminy, [W2, W3, W4, W5, W6]));
    expect(textOf(html(<Contact />))).toEqual([...applyChanges(old.kontakt, [W7]), ...newTexts.card]);
  });

  it('leads the hero and FAQ links to the booking section and the booking card to the contact section', () => {
    expect(html(<Hero />)).toMatch(/<a class="button [^"]*" href="#terminy">/);
    expect(html(<Faq />)).toContain(`<a href="#terminy">${W1.link}</a>`);
    expect(html(<Booking />)).toContain(`<a href="#kontakt">${W6.link}</a>`);
  });

  it('holds 3000, 1000 and all 15 reviews, with nothing hidden from readers or by an inline style', () => {
    expect(reviews).toHaveLength(15);
    expect(html(<Reviews {...reviewsProps} />).match(/<figure\b/g)).toHaveLength(15);
    expect(page).toContain('ponad 3000');
    expect(page).toContain('ponad 1000');
    expect(page.match(/role="img" aria-label="5 na 5 gwiazdek"/g)).toHaveLength(15);
    expect(page).not.toMatch(/\shidden(?=[\s=>])/);
    // next/image writes `color:transparent` on every picture; that hides nothing.
    expect(page.replaceAll(' style="color:transparent"', '')).not.toMatch(/\sstyle=/);
    const hiddenFromReaders = [...page.matchAll(/<(\w+)[^>]*\saria-hidden="true"/g)].map((match) => match[0]);
    expect(hiddenFromReaders.filter((tag) => !tag.startsWith('<svg') && !/class="[^"]*mark/.test(tag))).toEqual([]);
  });

  it('takes phone, email and addresses from contact.ts', () => {
    const escape = (text: string) => text.replace(/&/g, '&amp;');
    const contactHtml = html(<Contact />);
    for (const value of [contact.phone.href, contact.email.href, contact.instagram.href, ...contact.addresses.map((a) => a.mapHref)]) {
      expect(contactHtml).toContain(`href="${escape(value)}"`);
    }
    expect(contactHtml).toContain(contact.phone.text);
    for (const file of ['hero', 'intro', 'about', 'stats', 'adhd', 'reviews', 'booking', 'contact']) {
      const source = readFileSync(new URL(`../../src/sections/${file}.tsx`, import.meta.url), 'utf8');
      expect(source, file).not.toMatch(/731|gmail|Chopin|Koncert|instagram\.com|znanylekarz\.pl/i);
    }
  });

  it('gives Stats its three figures as props, with the tokens filled, and shows today\'s text', () => {
    const items = statItems(liczby);
    expect(items).toEqual([
      { label: 'sesji psychoterapii i poradnictwa', text: 'ponad', number: 3000 },
      { label: 'godzin szkoleń', text: 'ponad', number: 1000 },
      { label: 'w zawodzie psychologa', text: 'od 2022 r.' },
    ]);
    expect(textOf(html(<Stats items={items} />))).toEqual(old['o-mnie'].slice(-6));
  });

  it('shows only what Reviews is given, and computes each review\'s date text from its date', () => {
    const one = { text: '„Krótko.”', date: '2024-02-29', dateText: '29 lutego 2024' };
    const lines = textOf(html(<Reviews heading={<>Inne <em>opinie</em></>} reviews={[one]} allReviewsHref="https://example.pl/opinie" />));
    expect(lines).toEqual(['Inne opinie', '„Krótko.”', '★★★★★', '29 lutego 2024', 'Wszystkie opinie na ZnanyLekarz']);
    expect(reviews).toHaveLength(opinie.opinie.length);
    expect(reviews[0]).toEqual({ text: opinie.opinie[0]?.tresc, date: '2025-12-03', dateText: '3 grudnia 2025' });
    expect(reviews.map((review) => review.dateText)).toContain('1 lutego 2023');
  });

  it('keeps the content out of the client components: Reviews and Stats import no content module', () => {
    for (const file of ['reviews', 'stats']) {
      const source = readFileSync(new URL(`../../src/sections/${file}.tsx`, import.meta.url), 'utf8');
      expect(source.startsWith("'use client';"), file).toBe(true);
      const imports = [...source.matchAll(/^import\b[^;]*?from '([^']+)'/gm)].map((match) => match[1]);
      expect(imports.filter((path) => path?.startsWith('@/content/') && path !== '@/content/shared'), file).toEqual([]);
    }
  });
});
