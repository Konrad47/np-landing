import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InlineRichText } from '@/components/rich-text';
import { contact } from '@/content/contact';
import { liczby, opinie, opinieNaglowek, statItems, visibility } from '@/content/content';
import { reviews } from '@/content/reviews';
import HomePage from '@/app/page';
import { About } from '@/sections/about';
import { Adhd } from '@/sections/adhd';
import { Booking } from '@/sections/booking';
import { Contact } from '@/sections/contact';
import { Faq } from '@/sections/faq';
import { Hero, scrollCueOf } from '@/sections/hero';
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

/** The ids of the sections on a page, in order. */
const sectionIds = (markup: string) => [...markup.matchAll(/<section\b[^>]*?\sid="([^"]+)"/g)].map((match) => match[1]);
/** The words of the links in order; the brand is the first one. */
const linkTexts = (markup: string) => [...markup.matchAll(/<a [^>]*>(.*?)<\/a>/g)].map((m) => (m[1] ?? '').replace(/<[^>]*>/g, '').trim());

/**
 * The home page, header and footer built from content with these switches stored, as Natalia would set
 * them in the Studio. The generated file is replaced, so content.ts computes its map as the build does.
 */
async function homeWith(switches: Record<string, Record<string, boolean>>) {
  vi.resetModules();
  vi.doMock('@/content/content.generated.json', async (importOriginal) => {
    const original = (await importOriginal<{ default: Record<string, Record<string, unknown>> }>()).default;
    const changed = Object.fromEntries(Object.entries(switches).map(([document, values]) => [document, { ...original[document], ...values }]));
    return { default: { ...original, ...changed } };
  });
  const [{ default: Page }, { SiteFooter }] = await Promise.all([import('@/app/page'), import('@/components/site-footer')]);
  return { page: renderToStaticMarkup(<Page />), footer: renderToStaticMarkup(<SiteFooter />) };
}

const mockupState = { opinieNaglowek: { wlaczony: false }, faqNaglowek: { wlaczony: false }, terminy: { wlaczony: false }, dlaPacjenta: { wlaczony: false } };

describe('home page with parts switched off', () => {
  afterEach(() => {
    vi.doUnmock('@/content/content.generated.json');
    vi.resetModules();
  });

  it('in the mockup state, leaves out Opinie, FAQ and Terminy, and shows the four-item menu', async () => {
    const { page } = await homeWith(mockupState);
    expect(sectionIds(page)).toEqual(['poznajmy', 'o-mnie', 'wsparcie', 'adhd', 'artykuly', 'kontakt']);
    const menu = page.match(/<nav id="menu"[^>]*>(.*?)<\/nav>/)?.[1] ?? '';
    expect(linkTexts(menu)).toEqual(['O mnie', 'Jak pomagam', 'Diagnoza ADHD', 'Artykuły']);
    expect(page).not.toContain('5 na 5 gwiazdek');
  });

  it('in the mockup state, leads the hero’s "Umów wizytę" to Kontakt and links no hidden part', async () => {
    const { page } = await homeWith(mockupState);
    expect(page).toMatch(/<a class="button [^"]*" href="#kontakt"><svg[^]*?<\/svg> Umów wizytę<\/a>/);
    const hrefs = [...page.matchAll(/\shref="([^"]*)"/g)].map((match) => match[1]);
    expect(hrefs.filter((href) => /^\/?#(opinie|faq|terminy)$|^\/dla-pacjenta/.test(href ?? ''))).toEqual([]);
  });

  it('in the mockup state, keeps Dla pacjenta out of the full footer', async () => {
    const { page, footer } = await homeWith(mockupState);
    const instagram = linkTexts(footer)[2] as string;
    expect(linkTexts(footer)).toEqual(['Natalia Pisarek', 'Artykuły', instagram, 'Polityka prywatności', 'Wróć na górę']);
    // Rendered alone, the footer starts with React's hint for its picture; in the page it went to the top.
    expect(page).toContain(footer.replace(/^(?:<link rel="preload"[^>]*>)+/, ''));
  });

  it('hides Liczby with O mnie, the teaser with its switch, and moves the scroll cue past a hidden quote', async () => {
    const { page } = await homeWith({ oMnie: { wlaczony: false }, cytat: { wlaczony: false }, artykulyStrona: { zajawkaWlaczona: false } });
    expect(sectionIds(page)).toEqual(['wsparcie', 'adhd', 'opinie', 'faq', 'terminy', 'kontakt']);
    expect(page).not.toContain('ponad 3000');
    expect(page).toMatch(/<a class="[^"]*" href="#wsparcie" aria-label="Przewiń do następnej sekcji">/);
  });

  it('leads the scroll cue to the first shown section after Powitanie, named as the introduction only for the quote', () => {
    expect(scrollCueOf(visibility)).toEqual({ href: '#poznajmy', label: 'Przewiń do wprowadzenia' });
    expect(scrollCueOf({ ...visibility, cytat: false })).toEqual({ href: '#o-mnie', label: 'Przewiń do następnej sekcji' });
    expect(scrollCueOf({ ...visibility, cytat: false, oMnie: false, jakPomagam: false, diagnozaAdhd: false, opinie: false })).toEqual({
      href: '#artykuly',
      label: 'Przewiń do następnej sekcji',
    });
    const none = Object.fromEntries(Object.keys(visibility).map((key) => [key, false])) as typeof visibility;
    expect(scrollCueOf(none)).toEqual({ href: '#kontakt', label: 'Przewiń do następnej sekcji' });
  });
});
