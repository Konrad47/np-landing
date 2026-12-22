import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { contact } from '@/content/contact';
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
import { Support } from '@/sections/support';
import newTexts from '../fixtures/new-texts.json';
import oldTexts from '../fixtures/old-texts.json';
import { applyChanges, textOf } from './text-of';

const { W1, W2, W3, W4, W5, W6, W7 } = newTexts.changes;
const old = oldTexts.home;
const page = renderToStaticMarkup(<HomePage />);
const html = (element: React.ReactElement) => renderToStaticMarkup(element);

describe('home page sections', () => {
  it('has all eight sections in the old order, the skip link first and the content in main', () => {
    // React writes hints for the header's pictures first; in a real page they go to the head.
    const body = page.replace(/^(?:<link rel="preload"[^>]*>)+/, '');
    expect(body.startsWith('<a class="skip" href="#tresc">')).toBe(true);
    expect(page).toContain('<main id="tresc">');
    const ids = [...page.matchAll(/<section\b[^>]*?\sid="([^"]+)"/g)].map((match) => match[1]);
    expect(ids).toEqual(['poznajmy', 'o-mnie', 'wsparcie', 'adhd', 'opinie', 'faq', 'terminy', 'kontakt']);
  });

  it('shows the old text of every section, with W1-W7 applied', () => {
    expect(textOf(html(<Hero />))).toEqual(old.hero);
    expect(textOf(html(<Intro />))).toEqual(old.poznajmy);
    expect(textOf(html(<About />))).toEqual(old['o-mnie']);
    expect(textOf(html(<Support />))).toEqual(old.wsparcie);
    expect(textOf(html(<Adhd />))).toEqual(old.adhd);
    expect(textOf(html(<Reviews />))).toEqual(old.opinie);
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
    expect(html(<Reviews />).match(/<figure\b/g)).toHaveLength(15);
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
});
