import { readdirSync, readFileSync } from 'node:fs';
import { act, lazy, type ComponentProps, type ComponentType, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { prerender } from 'react-dom/static';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { slotHref } from '@/booking/booking-link';
import { Calendar } from '@/booking/calendar';
import calendarStyles from '@/booking/calendar.module.css';
import { canNext, canPrev, initialState, isLoading, type CalendarState } from '@/booking/calendar-state';
import type { ConsultationType } from '@/booking/consultation-types';
import { Icon } from '@/components/icon';
import type { MonthSlots, SlotSource } from '@/booking/slots';
import { contact } from '@/content/contact';
import { Contact } from '@/sections/contact';
import contactStyles from '@/sections/contact.module.css';
import { fakeSlotSources } from '../fakes/slot-source';

const booking = { user: 'test-gabinet', event: 'konsultacja-online' };
const link = 'https://cal.com/test-gabinet/konsultacja-online';
const profile = 'https://cal.com/test-gabinet';
const html = (element: React.ReactElement) => renderToStaticMarkup(element);
const escape = (text: string) => text.replace(/&/g, '&amp;');

/** Two public consultation types of a profile, in Cal.com's order. */
const types: ConsultationType[] = [
  { slug: 'konsultacja-online', title: 'Konsultacja online', minutes: 50, description: 'Rozmowa <b>online</b> & plan.', price: 15000, currency: 'pln' },
  { slug: 'sesja-diagnostyczna', title: 'Sesja diagnostyczna', minutes: 90, description: 'Wstępne rozpoznanie trudności.', price: 0, currency: 'pln' },
];

/**
 * The booking section, loaded again with the calendar switched on in the content. Outside a Next build,
 * next/dynamic renders nothing on the server, so it is replaced by what the App Router's version does:
 * a lazy component that the server renders once it has loaded. With `calendar`, the client calendar is
 * replaced by a stand-in that records its props and draws the fallback card it is given.
 */
type SectionOptions = { bookingLink?: string; bookingTypes?: ConsultationType[]; calendar?: unknown[] };
async function bookingSectionOn({ bookingLink = link, bookingTypes = [], calendar }: SectionOptions = {}) {
  vi.resetModules();
  vi.doMock('@/content/content', async (importOriginal) => {
    const content = await importOriginal<typeof import('@/content/content')>();
    return { ...content, bookingTypes, kalendarzRezerwacji: { ...content.kalendarzRezerwacji, wlaczony: true, linkDoRezerwacji: bookingLink } };
  });
  vi.doMock('next/dynamic', () => ({
    default: (load: () => Promise<ComponentType>) => lazy(() => load().then((component) => ({ default: component }))),
  }));
  if (calendar) {
    vi.doMock('@/booking/booking-calendar', () => ({
      BookingCalendar: (props: { fallback: ReactNode }) => {
        calendar.push(props);
        return props.fallback;
      },
    }));
  }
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
  vi.doUnmock('@/booking/booking-calendar');
  vi.doUnmock('@/booking/calcom');
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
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

describe('booking section with the calendar on and Terminy hidden', () => {
  it('is left out of the home page with every link to Cal.com, and "Umów wizytę" leads to Kontakt', async () => {
    // next.config.ts writes BOOKING_CALENDAR empty in this state, so the calendar's code stays out too.
    vi.stubEnv('BOOKING_CALENDAR', '');
    vi.resetModules();
    vi.doMock('@/content/content', async (importOriginal) => {
      const content = await importOriginal<typeof import('@/content/content')>();
      const { visibilityOf } = await import('@/content/visibility');
      const terminy = { ...content.terminy, wlaczony: false };
      const kalendarzRezerwacji = { ...content.kalendarzRezerwacji, wlaczony: true, linkDoRezerwacji: link };
      const visibility = visibilityOf({ ...content, artykulyStrona: content.articlesPage, terminy }, content.articles.length);
      return { ...content, terminy, kalendarzRezerwacji, visibility };
    });
    const { default: HomePage } = await import('@/app/page');
    const page = html(<HomePage />);
    expect(page).not.toContain('id="terminy"');
    expect(page).not.toContain('cal.com');
    expect(page).not.toContain('Zarezerwuj termin');
    expect(page).toMatch(/<a class="button [^"]*" href="#kontakt"><svg/);
  });
});

/** The opening tags of the links to Cal.com, in order. */
const calLinks = (markup: string) => markup.match(/<a [^>]*href="https:\/\/cal\.com[^"]*"[^>]*>/g) ?? [];
/** The markup with React's generated ids blanked, which differ between a prerender and a plain render. */
const withoutIds = (markup: string) => markup.replace(/(id|aria-labelledby)="[^"]*"/g, '$1=""');

describe('consultation types in the booking section', () => {
  it('with a profile link, puts the type links on top of the fallback card, none chosen, and books through the profile page', async () => {
    vi.stubEnv('BOOKING_CALENDAR', 'on');
    const props: unknown[] = [];
    const Booking = await bookingSectionOn({ bookingLink: profile, bookingTypes: types, calendar: props });
    const on = await prerendered(<Booking />);

    // The client calendar gets plain props, so it never needs the content model or the switch.
    expect(props).toEqual([{ user: 'test-gabinet', event: undefined, types, fallback: expect.anything(), termsHref: '/regulamin' }]);
    const card = on.slice(on.lastIndexOf('<div data-reveal="true">'));
    // The links first, with no description, then the icon, the sentence, the button, phone and e-mail.
    expect(card).toMatch(
      new RegExp(`^<div data-reveal="true"><div class="card [^"]*"><div class="${calendarStyles.types}"><span [^>]*>Rodzaj konsultacji</span><div [^>]*>(<a [^>]*>.*?</a>){2}</div></div><svg`),
    );
    expect(calLinks(card)).toEqual([
      `<a class="${calendarStyles.type}" href="${profile}/konsultacja-online">`,
      `<a class="${calendarStyles.type}" href="${profile}/sesja-diagnostyczna">`,
      `<a class="button" href="${profile}">`,
    ]);
    expect(card).toContain(`<a class="button" href="${profile}">Zarezerwuj termin<svg`);
    expect(card.indexOf('Zarezerwuj termin')).toBeGreaterThan(card.indexOf('<svg'));
    expect(card).not.toContain('aria-current');
    expect(card).not.toContain(calendarStyles.tdesc);
    expect(card).toContain(`href="${escape(contact.phone.href)}"`);
    expect(card).toContain(`href="${escape(contact.email.href)}"`);
    // Without JavaScript the delivered card is the same.
    vi.stubEnv('BOOKING_CALENDAR', '');
    const WithoutClient = await bookingSectionOn({ bookingLink: profile, bookingTypes: types });
    expect(withoutIds(html(<WithoutClient />))).toBe(withoutIds(on));
  });

  it('with a profile link and no public type, shows only the fallback card, without links, booking through the profile page', async () => {
    vi.stubEnv('BOOKING_CALENDAR', 'on');
    const props: unknown[] = [];
    const Booking = await bookingSectionOn({ bookingLink: profile, bookingTypes: [], calendar: props });
    const on = await prerendered(<Booking />);

    expect(props).toEqual([]);
    expect(on).not.toContain('Rodzaj konsultacji');
    expect(calLinks(on)).toEqual([`<a class="button" href="${profile}">`]);
    expect(on).toContain('Zarezerwuj termin<svg');
  });

  it('with a one-event link, renders today’s fallback card and calendar for that event, with no type links', async () => {
    vi.stubEnv('BOOKING_CALENDAR', 'on');
    const props: unknown[] = [];
    const Booking = await bookingSectionOn({ calendar: props });
    const on = await prerendered(<Booking />);
    expect(props).toEqual([expect.objectContaining({ user: 'test-gabinet', event: 'konsultacja-online', types: [] })]);
    expect(on).not.toContain('Rodzaj konsultacji');
    expect(calLinks(on)).toEqual([`<a class="button" href="${link}">`]);

    // In the browser: the calendar as today, card for card, with the hours of the event.
    const page = await clientCalendar({ event: 'konsultacja-online', types: [] });
    expect(page.asked).toEqual(['2026-12', '2027-01', '2027-02'].map((month) => ({ slug: 'konsultacja-online', month })));
    const today = calendar(opened({ '2026-12': {}, '2027-01': january, '2027-02': {} }, '2027-01', { day: '2027-01-07' }));
    expect(withoutIds(page.card().outerHTML)).toBe(withoutIds(today));
    page.click(page.button('10:00'));
    expect(page.reserve()?.getAttribute('href')).toBe(slotHref(booking, '2027-01-07T09:00:00.000Z'));
  });

  it('in the browser, chooses the first type: its link is marked, its description shows as text, and its hours are asked for', async () => {
    const page = await clientCalendar({ types });
    const card = page.card();
    const [online, diagnosis] = page.typeLinks();

    expect(page.asked).toEqual(['2026-12', '2027-01', '2027-02'].map((month) => ({ slug: 'konsultacja-online', month })));
    expect(online?.getAttribute('aria-current')).toBe('true');
    expect(diagnosis?.getAttribute('aria-current')).toBeNull();
    const description = card.querySelector(`p.${calendarStyles.tdesc}`);
    expect(description?.childNodes.map((node) => node.nodeType)).toEqual([3]);
    expect(description?.textContent).toBe(types[0]!.description);
    // The picker comes first in the card, then today's calendar unchanged.
    const picker = card.firstChild as FakeElement;
    expect(picker.getAttribute('class')).toBe(calendarStyles.types);
    const today = calendar(opened({ '2026-12': {}, '2027-01': january, '2027-02': {} }, '2027-01', { day: '2027-01-07' }));
    expect(withoutIds(card.outerHTML.replace(picker.outerHTML, ''))).toBe(withoutIds(today));
  });

  it('in the browser, a plain click on another type starts a fresh calendar of its hours and keeps the focus on the chosen link', async () => {
    const page = await clientCalendar({ types });
    page.click(page.button('10:00'));
    expect(page.reserve()?.getAttribute('href')).toBe(slotHref(booking, '2027-01-07T09:00:00.000Z'));

    const diagnosis = page.typeLinks()[1]!;
    diagnosis.focus();
    const click = page.click(diagnosis);
    expect(click.defaultPrevented).toBe(true);
    // Nothing carried over: no day, no hour, no booking link, until the new hours arrive.
    expect(page.card().outerHTML).not.toContain('aria-pressed="true"');
    expect(page.reserve()).toBeNull();
    const chosen = page.typeLinks()[1]!;
    expect(chosen.getAttribute('aria-current')).toBe('true');
    expect(page.typeLinks()[0]!.getAttribute('aria-current')).toBeNull();
    expect(page.document.activeElement).toBe(chosen);
    expect(page.card().querySelector(`p.${calendarStyles.tdesc}`)?.textContent).toBe(types[1]!.description);

    await page.settle();
    expect(page.asked.filter(({ slug }) => slug === 'sesja-diagnostyczna').map(({ month }) => month)).toEqual(['2026-12', '2027-01', '2027-02']);
    expect(page.day('7').hasAttribute('disabled')).toBe(true);
    expect(page.day('12').getAttribute('aria-pressed')).toBe('true');
    expect(page.button('11:00').getAttribute('aria-pressed')).toBe('false');
    expect(page.reserve()).toBeNull();
    page.click(page.button('11:00'));
    expect(page.reserve()?.getAttribute('href')).toBe(slotHref({ user: 'test-gabinet', event: 'sesja-diagnostyczna' }, '2027-01-12T10:00:00.000Z'));
  });

  it('in the browser, a click with a modifier key opens the type’s page as a link and does not switch', async () => {
    const page = await clientCalendar({ types });
    const asked = page.asked.length;

    for (const modifier of ['ctrlKey', 'metaKey', 'shiftKey'] as const) {
      const click = page.click(page.typeLinks()[1]!, { [modifier]: true });
      expect(click.defaultPrevented).toBe(false);
    }
    await page.settle();
    expect(page.typeLinks()[0]!.getAttribute('aria-current')).toBe('true');
    expect(page.asked).toHaveLength(asked);
    expect(page.day('7').getAttribute('aria-pressed')).toBe('true');
  });

  it('in the browser, pressing the chosen type, or another with Alt or the middle button, keeps the calendar and its hour', async () => {
    const page = await clientCalendar({ types });
    page.click(page.button('10:00'));
    const asked = page.asked.length;

    expect(page.click(page.typeLinks()[0]!).defaultPrevented).toBe(true);
    expect(page.click(page.typeLinks()[1]!, { altKey: true }).defaultPrevented).toBe(false);
    expect(page.click(page.typeLinks()[1]!, { button: 1 }).defaultPrevented).toBe(false);
    await page.settle();

    expect(page.asked).toHaveLength(asked);
    expect(page.typeLinks()[0]!.getAttribute('aria-current')).toBe('true');
    expect(page.reserve()?.getAttribute('href')).toBe(slotHref(booking, '2027-01-07T09:00:00.000Z'));
  });

  it('in the browser, a switch aborts the old type’s requests, and their late failure changes nothing', async () => {
    const old: { signal: AbortSignal; reject: (error: Error) => void }[] = [];
    const page = await clientCalendar({
      types,
      answer: (slug, signal) => (slug === 'konsultacja-online' ? new Promise((_resolve, reject) => old.push({ signal, reject })) : undefined),
    });
    expect(old.length).toBeGreaterThan(0);
    expect(old.map(({ signal }) => signal.aborted)).not.toContain(true);

    page.click(page.typeLinks()[1]!);
    expect(old.map(({ signal }) => signal.aborted)).not.toContain(false);
    for (const { reject } of old) reject(new Error('Too late'));
    await page.settle();

    expect(page.card().textContent).not.toContain('Karta zapasowa');
    expect(page.day('12').getAttribute('aria-pressed')).toBe('true');
  });

  it('in the browser, a type whose hours fail, as after a rename in Cal.com, brings the fallback card back with the focus on its button', async () => {
    const page = await clientCalendar({
      types,
      answer: (slug) => (slug === 'sesja-diagnostyczna' ? Promise.reject(new Error('No such event type')) : undefined),
    });
    const diagnosis = page.typeLinks()[1]!;
    diagnosis.focus();
    page.click(diagnosis);
    await page.settle();

    expect(page.card().textContent).toContain('Karta zapasowa');
    expect(page.typeLinks()).toEqual([]);
    expect((page.document.activeElement as FakeElement).textContent).toBe('Zarezerwuj termin');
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
    expect([...reached]).toEqual(expect.arrayContaining(['calendar-state.ts', 'calcom.ts', 'dates.ts', 'booking-link.ts', 'type-picker.tsx', 'consultation-types.ts']));
    expect(reached).not.toContain('event-types.ts');
    const forbidden = ['@/content/model', '../content/model', '../content/model.ts', './switch', './switch.ts', '@/booking/switch', './event-types', './event-types.ts', '@/booking/event-types'];
    for (const name of reached) {
      expect(importsOf(name).filter((path) => forbidden.includes(path) || path.startsWith('@/content/')), name).toEqual([]);
    }
  });
});

// The hours of the two types: the first has 9:00 and 10:00 on 7 January, the second 11:00 on 12 January.
const typeSlots = {
  'konsultacja-online': { '2026-12': {}, '2027-01': january, '2027-02': {} },
  'sesja-diagnostyczna': { '2026-12': {}, '2027-01': { '2027-01-12': ['2027-01-12T10:00:00.000Z'] }, '2027-02': {} },
};

/** Unmounts the calendars rendered by the test, before its stand-in document goes. */
const unmounts: (() => void)[] = [];
afterEach(() => {
  for (const unmount of unmounts.splice(0)) unmount();
});

/**
 * The client calendar as it runs in the browser on 25 December 2026, rendered by react-dom/client into
 * the stand-in document below, with Cal.com replaced by one fake source per slug.
 */
async function clientCalendar({
  event,
  types: shown,
  answer,
}: {
  event?: string;
  types: ConsultationType[];
  /** Answers a month request in place of the fake source, when it returns a promise. */
  answer?: (slug: string, signal: AbortSignal) => Promise<MonthSlots> | undefined;
}) {
  vi.doUnmock('@/booking/booking-calendar');
  vi.resetModules();
  vi.useFakeTimers({ now, toFake: ['Date'] });
  const document = new FakeDocument();
  vi.stubGlobal('window', document.defaultView);
  vi.stubGlobal('document', document);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const sources = fakeSlotSources(typeSlots);
  vi.doMock('@/booking/calcom', () => ({
    calcomSource: ({ event: slug }: { event: string }): SlotSource => {
      const source = sources.sourceFor(slug);
      return { month: (month, signal) => answer?.(slug, signal) ?? source.month(month, signal) };
    },
  }));
  const { BookingCalendar } = await import('@/booking/booking-calendar');
  const { createRoot } = await import('react-dom/client');

  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container as unknown as HTMLElement);
  unmounts.push(() => act(() => root.unmount()));
  const settle = () =>
    act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  await act(async () => root.render(<BookingCalendar user="test-gabinet" event={event} types={shown} fallback={fallbackCard} termsHref="/regulamin" />));
  await settle();

  const card = () => container.firstChild as FakeElement;
  const buttons = () => card().querySelectorAll('button');
  return {
    document,
    asked: sources.asked,
    settle,
    card,
    typeLinks: () => card().querySelectorAll(`a.${calendarStyles.type}`),
    button: (text: string) => buttons().find((button) => button.textContent === text)!,
    day: (number: string) => buttons().find((button) => button.textContent === number && button.hasAttribute('aria-label'))!,
    reserve: () => card().querySelectorAll('a.button').find((anchor) => anchor.textContent === 'Zarezerwuj') ?? null,
    /** A primary click, as the browser dispatches it; the event tells whether the default was prevented. */
    click(target: FakeElement, init: Partial<Pick<FakeEvent, 'button' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>> = {}) {
      const event = fakeEvent('click', init);
      act(() => {
        target.dispatchEvent(event);
      });
      return event;
    },
  };
}

/** A stand-in for the server's fallback card: its sentence and its booking button. */
const fallbackCard = (
  <div>
    <p>Karta zapasowa</p>
    <a className="button" href={profile}>
      Zarezerwuj termin
    </a>
  </div>
);

// A stand-in document. The unit tests have no browser DOM, so the client calendar renders into this:
// elements, text, attributes, focus and bubbling events, only as far as react-dom and the calendar use them.

type FakeEvent = {
  type: string;
  bubbles: boolean;
  cancelable: boolean;
  button: number;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  defaultPrevented: boolean;
  timeStamp: number;
  target: FakeNode | null;
  currentTarget: FakeNode | null;
  stopped: boolean;
  preventDefault(): void;
  stopPropagation(): void;
};

function fakeEvent(type: string, init: Partial<FakeEvent> = {}): FakeEvent {
  return {
    type,
    bubbles: true,
    cancelable: true,
    button: 0,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    defaultPrevented: false,
    timeStamp: Date.now(),
    target: null,
    currentTarget: null,
    stopped: false,
    preventDefault() {
      this.defaultPrevented = true;
    },
    stopPropagation() {
      this.stopped = true;
    },
    ...init,
  };
}

const htmlNamespace = 'http://www.w3.org/1999/xhtml';
/** As React's server renderer escapes text and attribute values. */
const escapeMarkup = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
type Listener = { type: string; listener: (event: FakeEvent) => void; capture: boolean };

class FakeNode {
  parentNode: FakeNode | null = null;
  childNodes: FakeNode[] = [];
  onclick: unknown = null;
  private listeners: Listener[] = [];
  readonly ownerDocument: FakeDocument | null;
  readonly nodeType: number;
  readonly nodeName: string;
  constructor(ownerDocument: FakeDocument | null, nodeType: number, nodeName: string) {
    this.ownerDocument = ownerDocument;
    this.nodeType = nodeType;
    this.nodeName = nodeName;
  }
  protected get doc(): FakeDocument {
    return this.ownerDocument ?? (this as unknown as FakeDocument);
  }
  get firstChild(): FakeNode | null {
    return this.childNodes[0] ?? null;
  }
  get lastChild(): FakeNode | null {
    return this.childNodes.at(-1) ?? null;
  }
  get nextSibling(): FakeNode | null {
    const siblings = this.parentNode?.childNodes ?? [];
    return siblings[siblings.indexOf(this) + 1] ?? null;
  }
  get parentElement(): FakeElement | null {
    return this.parentNode instanceof FakeElement ? this.parentNode : null;
  }
  get textContent(): string {
    return this.childNodes.map((child) => child.textContent).join('');
  }
  set textContent(text: string) {
    for (const child of [...this.childNodes]) this.removeChild(child);
    if (text) this.appendChild(this.doc.createTextNode(text));
  }
  contains(node: FakeNode | null) {
    for (let at = node; at; at = at.parentNode) if (at === this) return true;
    return false;
  }
  appendChild(child: FakeNode) {
    return this.insertBefore(child, null);
  }
  insertBefore(child: FakeNode, before: FakeNode | null) {
    child.parentNode?.removeChild(child);
    this.childNodes.splice(before ? this.childNodes.indexOf(before) : this.childNodes.length, 0, child);
    child.parentNode = this;
    return child;
  }
  /** As in a browser, a removed element takes the focus with it, to the body. */
  removeChild(child: FakeNode) {
    if (child.contains(this.doc.activeElement)) this.doc.activeElement = this.doc.body;
    this.childNodes.splice(this.childNodes.indexOf(child), 1);
    child.parentNode = null;
    return child;
  }
  addEventListener(type: string, listener: Listener['listener'], options?: boolean | { capture?: boolean }) {
    this.listeners.push({ type, listener, capture: typeof options === 'boolean' ? options : Boolean(options?.capture) });
  }
  removeEventListener(type: string, listener: Listener['listener'], options?: boolean | { capture?: boolean }) {
    const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
    this.listeners = this.listeners.filter((entry) => entry.type !== type || entry.listener !== listener || entry.capture !== capture);
  }
  /** Capture from the top down to the target, then bubbling back up. */
  dispatchEvent(event: FakeEvent) {
    const path: FakeNode[] = [this];
    for (let at = this.parentNode; at; at = at.parentNode) path.push(at);
    event.target = this;
    const phase = (nodes: FakeNode[], capture: boolean) => {
      for (const node of nodes) {
        if (event.stopped) return;
        event.currentTarget = node;
        for (const entry of node.listeners) if (entry.type === event.type && entry.capture === capture) entry.listener.call(node, event);
      }
    };
    phase([...path].reverse(), true);
    phase(event.bubbles ? path : [this], false);
    return !event.defaultPrevented;
  }
}

class FakeText extends FakeNode {
  nodeValue: string;
  constructor(document: FakeDocument, nodeValue: string) {
    super(document, 3, '#text');
    this.nodeValue = nodeValue;
  }
  override get textContent() {
    return this.nodeValue;
  }
  override set textContent(text: string) {
    this.nodeValue = text;
  }
}

class FakeElement extends FakeNode {
  readonly style: Record<string, unknown> = { setProperty() {}, removeProperty() {} };
  private readonly attributes = new Map<string, string>();
  readonly localName: string;
  readonly namespaceURI: string;
  constructor(document: FakeDocument, localName: string, namespaceURI: string) {
    super(document, 1, namespaceURI === htmlNamespace ? localName.toUpperCase() : localName);
    this.localName = localName;
    this.namespaceURI = namespaceURI;
  }
  get tagName() {
    return this.nodeName;
  }
  setAttribute(name: string, value: unknown) {
    this.attributes.set(name, String(value));
  }
  setAttributeNS(_namespace: string | null, name: string, value: unknown) {
    this.setAttribute(name, value);
  }
  getAttribute(name: string) {
    return this.attributes.get(name) ?? null;
  }
  hasAttribute(name: string) {
    return this.attributes.has(name);
  }
  removeAttribute(name: string) {
    this.attributes.delete(name);
  }
  removeAttributeNS(_namespace: string | null, name: string) {
    this.removeAttribute(name);
  }
  focus() {
    this.doc.activeElement = this;
  }
  blur() {
    if (this.doc.activeElement === this) this.doc.activeElement = this.doc.body;
  }
  /** Selectors of a tag, classes and attributes, such as `a.button` or `a[aria-current="true"]`. */
  matches(selector: string) {
    const [, tag, rest = ''] = /^([a-z0-9]*)(.*)$/i.exec(selector)!;
    if (tag && tag.toLowerCase() !== this.localName) return false;
    const classes = (this.getAttribute('class') ?? '').split(/\s+/);
    for (const [, className, name, value] of rest.matchAll(/\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g)) {
      if (className && !classes.includes(className)) return false;
      if (name && (value === undefined ? !this.hasAttribute(name) : this.getAttribute(name) !== value)) return false;
    }
    return true;
  }
  querySelectorAll(selector: string): FakeElement[] {
    return this.childNodes
      .filter((child) => child instanceof FakeElement)
      .flatMap((child) => [...(child.matches(selector) ? [child] : []), ...child.querySelectorAll(selector)]);
  }
  querySelector(selector: string) {
    return this.querySelectorAll(selector)[0] ?? null;
  }
  /** As React's server renderer writes it, to compare with its markup. */
  get outerHTML(): string {
    const attributes = [...this.attributes].map(([name, value]) => ` ${name}="${escapeMarkup(value)}"`).join('');
    return `<${this.localName}${attributes}>${this.innerHTML}</${this.localName}>`;
  }
  get innerHTML(): string {
    return this.childNodes.map((child) => (child instanceof FakeElement ? child.outerHTML : escapeMarkup(child.textContent))).join('');
  }
}

class FakeDocument extends FakeNode {
  readonly documentElement: FakeElement;
  readonly head: FakeElement;
  readonly body: FakeElement;
  activeElement: FakeElement | null;
  readonly visibilityState = 'visible';
  readonly defaultView: Record<string, unknown>;
  constructor() {
    super(null, 9, '#document');
    this.documentElement = this.appendChild(this.createElement('html')) as FakeElement;
    this.head = this.documentElement.appendChild(this.createElement('head')) as FakeElement;
    this.body = this.documentElement.appendChild(this.createElement('body')) as FakeElement;
    this.activeElement = this.body;
    const view: Record<string, unknown> = { document: this, HTMLIFrameElement: class {}, navigator: globalThis.navigator, addEventListener() {}, removeEventListener() {} };
    view.top = view.self = view.window = view;
    this.defaultView = view;
  }
  createElement(name: string) {
    return new FakeElement(this, name, htmlNamespace);
  }
  createElementNS(namespace: string, name: string) {
    return new FakeElement(this, name, namespace);
  }
  createTextNode(text: string) {
    return new FakeText(this, text);
  }
}
