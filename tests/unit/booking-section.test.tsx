import { readdirSync, readFileSync } from 'node:fs';
import { lazy, type ComponentProps, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { prerender } from 'react-dom/static';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { slotHref } from '@/booking/booking-link';
import { Calendar } from '@/booking/calendar';
import { canNext, canPrev, initialState, isLoading, type CalendarState } from '@/booking/calendar-state';
import { Icon } from '@/components/icon';
import { contact } from '@/content/contact';
import { Contact } from '@/sections/contact';
import contactStyles from '@/sections/contact.module.css';

const booking = { user: 'test-gabinet', event: 'konsultacja-online' };
const link = 'https://cal.com/test-gabinet/konsultacja-online';
const html = (element: React.ReactElement) => renderToStaticMarkup(element);
const escape = (text: string) => text.replace(/&/g, '&amp;');

/**
 * The booking section, loaded again with the calendar switched on in the content. Outside a Next build,
 * next/dynamic renders nothing on the server, so it is replaced by what the App Router's version does:
 * a lazy component that the server renders once it has loaded.
 */
async function bookingSectionOn() {
  vi.resetModules();
  vi.doMock('@/content/content', async (importOriginal) => {
    const content = await importOriginal<typeof import('@/content/content')>();
    return { ...content, kalendarzRezerwacji: { ...content.kalendarzRezerwacji, wlaczony: true, linkDoRezerwacji: link } };
  });
  vi.doMock('next/dynamic', () => ({
    default: (load: () => Promise<ComponentType>) => lazy(() => load().then((component) => ({ default: component }))),
  }));
  return (await import('@/sections/booking')).Booking;
}

/** The HTML once every lazy part has loaded, as a prerendered page has it. */
async function prerendered(element: React.ReactElement) {
  const { prelude } = await prerender(element);
  return new Response(prelude).text();
}

afterEach(() => {
  vi.doUnmock('@/content/content');
  vi.doUnmock('next/dynamic');
  vi.unstubAllEnvs();
  vi.resetModules();
});

/** The calendar as the client entry renders it, with no-op callbacks. */
function calendar(state: CalendarState) {
  const props: ComponentProps<typeof Calendar> = {
    state,
    loading: isLoading(state),
    canPrev: canPrev(state),
    canNext: canNext(state),
    onDay: () => {},
    onHour: () => {},
    onPrev: () => {},
    onNext: () => {},
    slotHref: (start) => slotHref(booking, start),
    termsHref: '/regulamin',
  };
  return html(<Calendar {...props} />);
}

const now = new Date('2026-12-25T12:00:00Z');
// 8:00 and 9:00 UTC on 7 January 2027 are 9:00 and 10:00 in Warsaw.
const january = {
  '2027-01-07': ['2027-01-07T08:00:00.000Z', '2027-01-07T09:00:00.000Z'],
  '2027-01-08': ['2027-01-08T15:00:00.000Z'],
};
const opened = (months: CalendarState['months'], shown: string, rest: Partial<CalendarState> = {}): CalendarState => ({
  ...initialState(now),
  months,
  shown,
  opened: true,
  day: null,
  slot: null,
  notice: null,
  ...rest,
});

/** The day buttons of the grid, by their number. */
function dayButtons(markup: string): Map<string, string> {
  return new Map([...markup.matchAll(/<button[^>]*aria-label="[^"]*"[^>]*>(\d+)<\/button>/g)].map((match) => [match[1]!, match[0]]));
}

describe('booking section with the calendar on', () => {
  it('delivers the fallback card in the server HTML, with the left column as it is with the calendar off', async () => {
    const { Booking: BookingOff } = await import('@/sections/booking');
    const off = html(<BookingOff />);
    vi.stubEnv('BOOKING_CALENDAR', 'on');
    const Booking = await bookingSectionOn();
    const on = await prerendered(<Booking />);

    const leftColumn = off.slice(0, off.indexOf('<div class="card'));
    expect(leftColumn).toContain('<div data-reveal="true"><p class="eyebrow">');
    expect(on.startsWith(leftColumn)).toBe(true);
    expect(on.slice(leftColumn.length)).toMatch(/^<div data-reveal="true"><div class="card [^"]*">/);
    expect(on).toContain(`<a class="button" href="${link}">Zarezerwuj termin<svg`);
    expect(on).toContain(`href="${escape(contact.phone.href)}"`);
    expect(on).toContain(`href="${escape(contact.email.href)}"`);
    expect(on).toContain('<small>Wolisz zapytać o termin? Zadzwoń lub napisz. Przed płatnością przeczytaj <a href="/regulamin">regulamin</a>.</small>');
    // The calendar itself is drawn only in the browser: the client entry delivers just the card.
    expect(on).not.toContain('Kalendarz wolnych terminów');
    vi.stubEnv('BOOKING_CALENDAR', '');
    const WithoutClient = await bookingSectionOn();
    expect(html(<WithoutClient />)).toBe(on);
  });

  it('keeps the contact card exactly as it was: the phone and e-mail rows come from DirectContact', async () => {
    const { DirectContact } = await import('@/components/direct-contact');
    const { phone, email } = contact;
    const emailParts = email.text.split(/(?=@)|(?=\.[^.@]+@)/);
    const rows =
      `<a class="${contactStyles.direct}" href="${escape(phone.href)}">${html(<Icon name="tel" />)}<span><small>Telefon</small>${phone.text}</span></a>` +
      `<a class="${contactStyles.direct}" href="${escape(email.href)}">${html(<Icon name="mail" />)}<span><small>E-mail</small>${emailParts.join('<wbr/>')}</span></a>`;

    expect(emailParts.length).toBeGreaterThan(1);
    expect(html(<DirectContact />)).toBe(rows);
    expect(html(<Contact />)).toContain(`</h3>${rows}<small class="${contactStyles.hint}">`);
  });
});

describe('calendar view', () => {
  it('while loading, shows the current month with every day and both month buttons disabled, busy and announced', () => {
    const markup = calendar(initialState(now));

    expect(markup).toMatch(/^<div class="card [^"]*" role="group" aria-label="Kalendarz wolnych terminów" aria-busy="true"/);
    expect(markup).toContain('<h3 aria-live="polite">Grudzień 2026</h3>');
    expect(markup).toMatch(/<button type="button" aria-label="Poprzedni miesiąc" disabled="">/);
    expect(markup).toMatch(/<button type="button" aria-label="Następny miesiąc" disabled="">/);
    const days = dayButtons(markup);
    expect(days.size).toBe(31);
    for (const button of days.values()) {
      expect(button).toContain('disabled=""');
      expect(button).not.toContain('aria-pressed');
    }
    expect(markup).toContain('<div aria-hidden="true"');
    expect(markup).toMatch(/<p [^>]*role="status"[^>]*>Sprawdzam wolne terminy…<\/p>/);
    expect(markup).toContain('Godziny według czasu w Polsce. Przed płatnością przeczytaj <a href="/regulamin">regulamin</a> — zasady odwołania i zwrotu.');
    expect(markup).not.toContain('BLIK');
  });

  it('marks the pressed day and the chosen hour, and links "Zarezerwuj" to that slot in the same window', () => {
    const state = opened({ '2026-12': {}, '2027-01': january, '2027-02': {} }, '2027-01', {
      day: '2027-01-07',
      slot: '2027-01-07T09:00:00.000Z',
    });
    const markup = calendar(state);
    const days = dayButtons(markup);

    expect(markup).not.toContain('aria-busy');
    expect(markup).toContain('<h3 aria-live="polite">Styczeń 2027</h3>');
    expect(days.get('7')).toContain('aria-pressed="true"');
    expect(days.get('7')).toContain('aria-label="czwartek, 7 stycznia 2027"');
    expect(days.get('8')).toContain('aria-pressed="false"');
    expect(days.get('1')).toContain('disabled=""');
    expect(days.get('1')).not.toContain('aria-pressed');
    expect(markup).toContain('Wolne godziny · czwartek, 7 stycznia');
    expect(markup).toMatch(/role="group" aria-labelledby="[^"]+"/);
    expect(markup).toMatch(/<button type="button" aria-pressed="false"[^>]*>9:00<\/button>/);
    expect(markup).toMatch(/<button type="button" aria-pressed="true"[^>]*>10:00<\/button>/);
    expect(markup).toContain('Wybrany termin');
    expect(markup).toContain('<strong>czwartek, 7 stycznia 2027, 10:00</strong>');
    const reserve = markup.match(/<a class="button"[^>]*>Zarezerwuj<svg/)?.[0];
    expect(reserve).toBe(`<a class="button" href="${escape(slotHref(booking, '2027-01-07T09:00:00.000Z'))}">Zarezerwuj<svg`);
    expect(reserve).not.toContain('target');
    // Previous goes back to December; January's next month has no hours.
    expect(markup).toMatch(/<button type="button" aria-label="Poprzedni miesiąc">/);
    expect(markup).toMatch(/<button type="button" aria-label="Następny miesiąc" disabled="">/);

    const taken = calendar({ ...state, slot: null, notice: 'taken' });
    expect(taken).toContain('<p role="status" tabindex="-1"');
    expect(taken).toContain('Ta godzina została właśnie zarezerwowana. Wybierz inną.</p>');
    expect(taken).not.toContain('Zarezerwuj<svg');
    expect(taken).not.toContain('Wybrany termin');
  });

  it('in a month without hours, disables every day and offers the next month only when it has hours', () => {
    const withNext = calendar(opened({ '2026-12': {}, '2027-01': january }, '2026-12'));
    const withoutNext = calendar(opened({ '2026-12': {}, '2027-01': {} }, '2026-12'));

    for (const markup of [withNext, withoutNext]) {
      for (const button of dayButtons(markup).values()) expect(button).toContain('disabled=""');
      expect(markup).toMatch(/<p [^>]*role="status"[^>]*>Brak wolnych godzin w tym miesiącu\. /);
      expect(markup).toMatch(/<a href="#kontakt">(z|Z)adzwoń lub napisz<\/a>/);
    }
    expect(withNext).toMatch(/<button type="button" class="[^"]*">Zobacz styczeń<\/button> albo <a href="#kontakt">zadzwoń lub napisz<\/a>\./);
    expect(withoutNext).not.toContain('Zobacz');
    expect(withoutNext).not.toContain('albo');
  });
});

describe('client modules of the calendar', () => {
  it('import neither the content model nor the build switch, directly or through another booking module', () => {
    const folder = new URL('../../src/booking/', import.meta.url);
    const files = readdirSync(folder).filter((name) => /\.tsx?$/.test(name));
    const source = (name: string) => readFileSync(new URL(name, folder), 'utf8');
    const importsOf = (name: string) => [...source(name).matchAll(/^import\b[^;]*?from '([^']+)'/gm)].map((match) => match[1]!);

    // Every booking module a client module reaches, starting from those marked 'use client'.
    const client = files.filter((name) => source(name).startsWith("'use client';"));
    expect(client).toEqual(expect.arrayContaining(['booking-calendar.tsx', 'calendar.tsx']));
    const reached = new Set(client);
    for (const name of reached) {
      for (const path of importsOf(name)) {
        const local = path.match(/^(?:\.\/|@\/booking\/)([^/]+?)(\.tsx?)?$/)?.[1];
        const file = local && files.find((candidate) => candidate.replace(/\.tsx?$/, '') === local);
        if (file) reached.add(file);
      }
    }
    expect([...reached]).toEqual(expect.arrayContaining(['calendar-state.ts', 'calcom.ts', 'dates.ts', 'booking-link.ts']));
    const forbidden = ['@/content/model', '../content/model', '../content/model.ts', './switch', './switch.ts', '@/booking/switch'];
    for (const name of reached) {
      expect(importsOf(name).filter((path) => forbidden.includes(path) || path.startsWith('@/content/')), name).toEqual([]);
    }
  });
});
