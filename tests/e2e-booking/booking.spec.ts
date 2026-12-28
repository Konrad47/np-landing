import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';
import { typeLabel, type ConsultationType } from '../../src/booking/consultation-types.ts';
import { addMonths, dayLabel, hourLabel, monthName, monthTitle, shortDayLabel, warsawMonth } from '../../src/booking/dates.ts';

// The build under test merges tests/fixtures/booking-on.ndjson into the seed and takes the profile's
// consultation types from tests/fixtures/booking-types.json. The files are read here, not
// content.generated.json, which the build rewrites only after the specs are loaded.
const root = join(import.meta.dirname, '../..');
type Document = { _id: string; [field: string]: unknown };
const documents = (file: string) =>
  readFileSync(join(root, file), 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Document);
const byId = (list: Document[], id: string) => list.find((document) => document._id === id)!;
const overlay = documents('tests/fixtures/booking-on.ndjson');
const seed = documents('assets/content/seed.ndjson');
const bookingPage = byId(overlay, 'kalendarzRezerwacji').linkDoRezerwacji as string;
type FixtureType = Omit<ConsultationType, 'minutes'> & { lengthInMinutes: number };
const types = (JSON.parse(readFileSync(join(root, 'tests/fixtures/booking-types.json'), 'utf8')) as { data: FixtureType[] }).data;
/** The first type is the one chosen when the page opens. */
const [online, diagnosis] = types as [FixtureType, FixtureType];
const typePage = (type: FixtureType) => `${bookingPage}/${type.slug}`;
const firm = byId(overlay, 'daneKontaktowe').daneFirmy as { nazwa: string; adres: string; nip: string; regon: string };
const termsTitle = byId(seed, 'regulamin').tytul as string;
type Block = { style?: string; children?: { text: string }[] };
const firstHeading = (blocks: Block[]) => blocks.find((block) => block.style === 'h2')!.children!.map((span) => span.text).join('');
const termsHeading = firstHeading(byId(seed, 'regulamin').tresc as Block[]);
const privacyHeading = firstHeading(byId(seed, 'kalendarzRezerwacji').prywatnosc as Block[]);
const firmLine = `${firm.nazwa} · ${firm.adres} · NIP ${firm.nip} · REGON ${firm.regon}`;

// The one agreed exception of tests/e2e/accessibility.spec.ts: the contrast of the two rose labels.
const agreedRule = 'color-contrast';
const agreedLabels = [
  '#adhd > .split.wrap > div[data-reveal="true"]:nth-child(1) > .eyebrow',
  '#terminy > .split.wrap > div[data-reveal="true"]:nth-child(1) > .eyebrow',
];

/** A month's free hours as the calendar reads them: a date to its starts, in UTC. */
type MonthSlots = Record<string, string[]>;
type Answer = MonthSlots | 'error' | 'abort';

/**
 * Cal.com as the browser sees it, from fixed answers: no request leaves the machine. The months are
 * counted from the test's own "now" (0 is the current month in Warsaw), so the answers never go stale.
 * The slot request is cross-origin with its own header, so the preflight and every answer carry the
 * CORS headers: without them the calendar would fall back to the card in WebKit and Chrome alike.
 */
async function fakeCalcom(page: Page, origin: string) {
  const current = warsawMonth(new Date());
  const month = (offset: number) => addMonths(current, offset);
  const cal = {
    month,
    /** The answer for each month offset; a month not listed has no free hours. */
    answers: {} as Record<number, Answer>,
    /** The answers of one consultation type, by its `eventTypeSlug`; a type not listed gets `answers`. */
    bySlug: {} as Record<string, Record<number, Answer>>,
    /** Every slot request that was answered, in order. */
    requests: [] as { url: URL; version: string | undefined }[],
    /** While set, slot requests wait for it. */
    held: null as Promise<void> | null,
    hold() {
      let release = () => {};
      cal.held = new Promise<void>((resolve) => (release = resolve));
      return () => {
        cal.held = null;
        release();
      };
    },
    served: (offset: number) => cal.requests.filter((request) => request.url.searchParams.get('start')?.startsWith(month(offset))).length,
  };
  const cors = { 'access-control-allow-origin': origin };

  await page.route('https://cal.com/**', (route) => route.abort('blockedbyclient'));
  await page.route('https://api.cal.com/**', async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') {
      return route.fulfill({
        status: 204,
        headers: { ...cors, 'access-control-allow-methods': 'GET', 'access-control-allow-headers': 'cal-api-version' },
      });
    }
    await cal.held;
    const url = new URL(request.url());
    cal.requests.push({ url, version: (await request.allHeaders())['cal-api-version'] });
    const start = url.searchParams.get('start') ?? '';
    const offset = [0, 1, 2, 3].find((candidate) => start.startsWith(month(candidate)));
    const answers = cal.bySlug[url.searchParams.get('eventTypeSlug') ?? ''] ?? cal.answers;
    const answer = (offset === undefined ? undefined : answers[offset]) ?? {};
    if (answer === 'abort') return route.abort('internetdisconnected');
    const headers = { ...cors, 'content-type': 'application/json' };
    if (answer === 'error') return route.fulfill({ status: 500, headers, body: '{"status":"error"}' });
    const data = Object.fromEntries(Object.entries(answer).map(([date, starts]) => [date, starts.map((slotStart) => ({ start: slotStart }))]));
    return route.fulfill({ status: 200, headers, body: JSON.stringify({ status: 'success', data }) });
  });
  return cal;
}

// Automatic, so a test that never reads it still cannot reach Cal.com.
const test = base.extend<{ cal: Awaited<ReturnType<typeof fakeCalcom>> }>({
  cal: [
    async ({ page, baseURL }, use) => {
      await use(await fakeCalcom(page, new URL(baseURL!).origin));
    },
    { auto: true },
  ],
});

/** A date of `month` and a start on it at `hour` UTC, which is a morning hour in Warsaw all year. */
const date = (month: string, day: number) => `${month}-${String(day).padStart(2, '0')}`;
const start = (month: string, day: number, hour: number) => `${date(month, day)}T${String(hour).padStart(2, '0')}:00:00.000Z`;

function parts(page: Page) {
  const section = page.locator('#terminy');
  const calendar = section.getByRole('group', { name: 'Kalendarz wolnych terminów' });
  const picker = section.getByRole('group', { name: 'Rodzaj konsultacji' });
  return {
    section,
    calendar,
    picker,
    types: picker.getByRole('link'),
    type: (type: FixtureType) => picker.locator(`a[href="${typePage(type)}"]`),
    description: (type: FixtureType) => section.getByText(type.description, { exact: true }),
    fallback: section.getByRole('link', { name: 'Zarezerwuj termin' }),
    prev: calendar.getByRole('button', { name: 'Poprzedni miesiąc' }),
    next: calendar.getByRole('button', { name: 'Następny miesiąc' }),
    title: calendar.locator('h3'),
    day: (value: string) => calendar.getByRole('button', { name: dayLabel(value), exact: true }),
    hours: (value: string) => calendar.getByRole('group', { name: `Wolne godziny · ${shortDayLabel(value)}` }).getByRole('button'),
    hour: (value: string, slotStart: string) =>
      calendar.getByRole('group', { name: `Wolne godziny · ${shortDayLabel(value)}` }).getByRole('button', { name: hourLabel(slotStart), exact: true }),
    book: calendar.getByRole('link', { name: 'Zarezerwuj', exact: true }),
    chosen: calendar.getByText('Wybrany termin'),
  };
}
type Parts = ReturnType<typeof parts>;

/** The calendar after its slots arrived: shown, not busy, and the fallback card gone. */
async function loaded(view: Parts) {
  await expect(view.calendar).toBeVisible();
  await expect(view.calendar).not.toHaveAttribute('aria-busy');
  await expect(view.fallback).toHaveCount(0);
}

/** One link per type, in the fixture's order, to its own Cal.com page, with its title, length and price. */
async function expectTypeLinks(view: Parts) {
  await expect(view.types).toHaveCount(types.length);
  for (const [index, type] of types.entries()) {
    const link = view.types.nth(index);
    await expect(link).toHaveAttribute('href', typePage(type));
    await expect(link.locator('strong')).toHaveText(type.title);
    await expect(link.locator('span')).toHaveText(typeLabel({ minutes: type.lengthInMinutes, price: type.price }));
  }
}

/** The card from the delivered HTML, with every way to book that does not need Cal.com's hours. */
async function expectFallback(view: Parts) {
  await expect(view.calendar).toHaveCount(0);
  await expect(view.fallback).toBeVisible();
  await expect(view.fallback).toHaveAttribute('href', bookingPage);
  await expectTypeLinks(view);
  // In the card, no type is chosen and so none is described.
  await expect(view.picker.locator('[aria-current]')).toHaveCount(0);
  for (const type of types) await expect(view.description(type)).toHaveCount(0);
  await expect(view.section.locator('a[href^="tel:"]')).toBeVisible();
  await expect(view.section.locator('a[href^="mailto:"]')).toBeVisible();
  await expect(view.section.getByText(/^Wolisz zapytać o termin\?/)).toBeVisible();
  await expect(view.section.locator('a[href="/regulamin"]')).toBeVisible();
}

async function axeFindsOnlyTheAgreed(page: Page, path: string) {
  // Counting digits, the rise-in and the page fade change colours while they run.
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => animation.playState === 'finished' || animation.effect?.getComputedTiming().iterations === Infinity),
  );
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  const found = violations.flatMap((violation) => violation.nodes.map((node) => ({ rule: violation.id, target: node.target.join(' ') })));
  expect(found.filter((item) => !(item.rule === agreedRule && agreedLabels.includes(item.target))), path).toEqual([]);
}

async function noHorizontalScroll(page: Page, path: string) {
  const widths = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  expect(widths.scroll, `${path} scrolls sideways at ${widths.client} px`).toBeLessThanOrEqual(widths.client);
}

test('after the slots load the calendar replaces the card, under a CSP that allows api.cal.com, with no axe finding beyond the agreed', async ({ page, cal }) => {
  await page.addInitScript(() => {
    const blocked: string[] = [];
    Object.assign(window, { blocked });
    document.addEventListener('securitypolicyviolation', (event) => blocked.push(`${event.effectiveDirective} ${event.blockedURI}`));
  });
  const month = cal.month(0);
  cal.answers = { 0: { [date(month, 7)]: [start(month, 7, 8), start(month, 7, 9)] }, 1: { [date(cal.month(1), 12)]: [start(cal.month(1), 12, 8)] } };

  const response = await page.goto('/');
  const directives = (response!.headers()['content-security-policy'] ?? '').split(';').map((part) => part.trim());
  expect(directives).toContain("connect-src 'self' https://api.cal.com");

  const view = parts(page);
  await loaded(view);
  await expect(view.title).toHaveText(monthTitle(month));
  await expect(view.day(date(month, 7))).toHaveAttribute('aria-pressed', 'true');

  // The shown month and the next, each asked once, without a key and with the dated API version.
  expect(cal.requests.map((request) => request.url.searchParams.get('start')).sort()).toEqual([date(month, 1), date(cal.month(1), 1)]);
  for (const { url, version } of cal.requests) {
    expect(url.origin + url.pathname).toBe('https://api.cal.com/v2/slots');
    expect(Object.fromEntries(url.searchParams)).toMatchObject({ username: 'test-gabinet', eventTypeSlug: 'konsultacja-online', timeZone: 'Europe/Warsaw' });
    expect(version).toBeTruthy();
  }

  await page.locator('#opinie figure[aria-hidden]').first().waitFor({ state: 'attached' });
  await axeFindsOnlyTheAgreed(page, '/');
  expect(await page.evaluate(() => (window as unknown as { blocked: string[] }).blocked)).toEqual([]);
});

test('the first type is chosen, with its description and its own hours, and only its hours are asked for', async ({ page, cal }) => {
  const month = cal.month(0);
  const hours = [start(month, 7, 8), start(month, 7, 9)];
  cal.bySlug = {
    [online.slug]: { 0: { [date(month, 7)]: hours } },
    [diagnosis.slug]: { 0: { [date(month, 12)]: [start(month, 12, 10)] } },
  };
  await page.goto('/');
  const view = parts(page);
  await loaded(view);

  await expectTypeLinks(view);
  await expect(view.type(online)).toHaveAttribute('aria-current', 'true');
  await expect(view.type(diagnosis)).not.toHaveAttribute('aria-current');
  await expect(view.description(online)).toBeVisible();
  await expect(view.description(diagnosis)).toHaveCount(0);
  await expect(view.day(date(month, 7))).toHaveAttribute('aria-pressed', 'true');
  await expect(view.day(date(month, 12))).toBeDisabled();
  await expect(view.hours(date(month, 7))).toHaveText(hours.map(hourLabel));
  expect(cal.requests.map((request) => request.url.searchParams.get('eventTypeSlug'))).toEqual([online.slug, online.slug]);
});

test('another type starts a fresh calendar of its own hours, keeps no hour, and "Zarezerwuj" leads to its page', async ({ page, cal }) => {
  const month = cal.month(0);
  const day = date(month, 7);
  // One start is free for both types, so a kept choice would show.
  const [eight, shared, ten] = [start(month, 7, 8), start(month, 7, 9), start(month, 7, 10)];
  cal.bySlug = {
    [online.slug]: { 0: { [day]: [eight, shared] } },
    [diagnosis.slug]: { 0: { [day]: [shared, ten] } },
  };
  await page.goto('/');
  const view = parts(page);
  await loaded(view);
  await view.hour(day, shared).click();
  await expect(view.book).toBeVisible();

  // By keyboard: WebKit does not focus a clicked link.
  await view.type(diagnosis).press('Enter');
  await expect(view.type(diagnosis)).toHaveAttribute('aria-current', 'true');
  await expect(view.type(diagnosis)).toBeFocused();
  await expect(view.type(online)).not.toHaveAttribute('aria-current');
  await loaded(view);
  await expect(view.description(diagnosis)).toBeVisible();
  await expect(view.description(online)).toHaveCount(0);
  await expect(view.hours(day)).toHaveText([hourLabel(shared), hourLabel(ten)]);
  await expect(view.hour(day, shared)).toHaveAttribute('aria-pressed', 'false');
  await expect(view.chosen).toHaveCount(0);
  await expect(view.book).toHaveCount(0);
  expect(cal.requests.filter((request) => request.url.searchParams.get('eventTypeSlug') === diagnosis.slug)).toHaveLength(2);
  // The link was not followed.
  expect(new URL(page.url()).pathname).toBe('/');

  await view.hour(day, shared).click();
  await expect(view.book).toHaveAttribute(
    'href',
    `${typePage(diagnosis)}?month=${month}&date=${day}&slot=${encodeURIComponent(shared)}&cal.tz=Europe%2FWarsaw`,
  );
});

test('a type whose month fails brings back the card with the type links, and its booking button takes the focus', async ({ page, cal }) => {
  const month = cal.month(0);
  cal.bySlug = {
    [online.slug]: { 0: { [date(month, 7)]: [start(month, 7, 8)] } },
    [diagnosis.slug]: { 0: { [date(month, 7)]: [start(month, 7, 8)] }, 1: 'error' },
  };
  await page.goto('/');
  const view = parts(page);
  await loaded(view);

  await view.type(diagnosis).press('Enter');
  await expectFallback(view);
  await expect(view.fallback).toBeFocused();
});

test('on a 390 px screen the type links stack at the full width, with no axe finding beyond the agreed', async ({ page, cal }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const month = cal.month(0);
  cal.answers = { 0: { [date(month, 7)]: [start(month, 7, 8)] } };
  await page.goto('/');
  const view = parts(page);
  await loaded(view);
  await view.picker.scrollIntoViewIfNeeded();

  // Read in one pass, so a moving page cannot shift one box against another.
  const boxes = await view.picker.evaluate((list) => {
    const { left, width } = list.getBoundingClientRect();
    return { left, width, links: Array.from(list.querySelectorAll('a'), (link) => link.getBoundingClientRect().toJSON() as DOMRect) };
  });
  expect(boxes.links).toHaveLength(types.length);
  for (const [index, link] of boxes.links.entries()) {
    expect(Math.abs(link.left - boxes.left)).toBeLessThan(1);
    expect(Math.abs(link.width - boxes.width)).toBeLessThan(1);
    if (index > 0) expect(link.top).toBeGreaterThanOrEqual(boxes.links[index - 1]!.bottom);
  }
  await noHorizontalScroll(page, '/');
  await page.locator('#opinie figure[aria-hidden]').first().waitFor({ state: 'attached' });
  await axeFindsOnlyTheAgreed(page, '/ with the type picker at 390 px');
});

test('while the slots load, the days are placeholders, both month buttons are disabled and the status says so', async ({ page, cal }) => {
  const month = cal.month(0);
  cal.answers = { 0: { [date(month, 7)]: [start(month, 7, 8)] } };
  const release = cal.hold();
  await page.goto('/');
  const view = parts(page);

  await expect(view.calendar).toHaveAttribute('aria-busy', 'true');
  await expect(view.calendar.getByRole('status')).toHaveText('Sprawdzam wolne terminy…');
  await expect(view.prev).toBeDisabled();
  await expect(view.next).toBeDisabled();
  await expect(view.day(date(month, 1))).toBeDisabled();
  await expect(view.calendar.locator('button:enabled')).toHaveCount(0);
  await expect(view.calendar.locator('button[aria-pressed]')).toHaveCount(0);

  release();
  await loaded(view);
  await expect(view.calendar.getByText('Sprawdzam wolne terminy…')).toHaveCount(0);
  await expect(view.day(date(month, 7))).toBeEnabled();
});

test('with hours only next month it opens there on the earliest free day, and a pressed hour leads to its booking page', async ({ page, cal }) => {
  const month = cal.month(1);
  const first = date(month, 7);
  const later = date(month, 12);
  const [nine, ten] = [start(month, 7, 8), start(month, 7, 9)];
  cal.answers = { 0: {}, 1: { [first]: [nine, ten], [later]: [start(month, 12, 10)] }, 2: {} };
  await page.goto('/');
  const view = parts(page);
  await loaded(view);

  await expect(view.title).toHaveText(monthTitle(month));
  await expect(view.day(first)).toHaveAttribute('aria-pressed', 'true');
  await expect(view.day(later)).toHaveAttribute('aria-pressed', 'false');
  await expect(view.day(date(month, 1))).toBeDisabled();
  await expect(view.hours(first)).toHaveText([hourLabel(nine), hourLabel(ten)]);
  await expect(view.chosen).toHaveCount(0);
  await expect(view.book).toHaveCount(0);

  await view.hour(first, ten).click();
  await expect(view.hour(first, ten)).toHaveAttribute('aria-pressed', 'true');
  await expect(view.chosen).toBeVisible();
  await expect(view.calendar.getByText(`${dayLabel(first)}, ${hourLabel(ten)}`, { exact: true })).toBeVisible();
  await expect(view.book).toHaveAttribute(
    'href',
    `${typePage(online)}?month=${month}&date=${first}&slot=${encodeURIComponent(ten)}&cal.tz=Europe%2FWarsaw`,
  );
  await expect(view.book).not.toHaveAttribute('target');

  // Another free day shows its own hours, and the choice is gone.
  await view.day(later).click();
  await expect(view.day(later)).toHaveAttribute('aria-pressed', 'true');
  await expect(view.hours(later)).toHaveText([hourLabel(start(month, 12, 10))]);
  await expect(view.book).toHaveCount(0);
});

test('the month buttons stop at the current month and before a month without hours, and an empty month points onward only when it can', async ({ page, cal }) => {
  const [current, following] = [cal.month(0), cal.month(1)];
  const view = parts(page);

  await test.step('hours this month only: both month buttons are disabled', async () => {
    cal.answers = { 0: { [date(current, 7)]: [start(current, 7, 8)] }, 1: {} };
    await page.goto('/');
    await loaded(view);
    await expect(view.title).toHaveText(monthTitle(current));
    await expect(view.prev).toBeDisabled();
    await expect(view.next).toBeDisabled();
  });

  await test.step('hours next month only: the empty current month points to it', async () => {
    cal.answers = { 0: {}, 1: { [date(following, 7)]: [start(following, 7, 8)] }, 2: {} };
    await page.goto('/');
    await loaded(view);
    await expect(view.title).toHaveText(monthTitle(following));
    await expect(view.prev).toBeEnabled();
    await view.prev.click();

    await expect(view.title).toHaveText(monthTitle(current));
    await expect(view.prev).toBeDisabled();
    await expect(view.next).toBeEnabled();
    await expect(view.day(date(current, 7))).toBeDisabled();
    await expect(view.calendar.locator('button[aria-pressed]')).toHaveCount(0);
    const status = view.calendar.getByRole('status');
    await expect(status).toHaveText(/^Brak wolnych godzin w tym miesiącu\./);
    await expect(status.getByRole('link', { name: /zadzwoń lub napisz/i })).toHaveAttribute('href', '#kontakt');
    await status.getByRole('button', { name: `Zobacz ${monthName(following)}` }).click();
    await expect(view.title).toHaveText(monthTitle(following));
  });

  await test.step('no hours in either month: the line names only the phone and e-mail', async () => {
    cal.answers = { 0: {}, 1: {} };
    await page.goto('/');
    await loaded(view);
    await expect(view.title).toHaveText(monthTitle(current));
    await expect(view.prev).toBeDisabled();
    await expect(view.next).toBeDisabled();
    const status = view.calendar.getByRole('status');
    await expect(status).toHaveText(/^Brak wolnych godzin w tym miesiącu\./);
    await expect(status.getByRole('button')).toHaveCount(0);
    await expect(status.getByRole('link', { name: /zadzwoń lub napisz/i })).toHaveAttribute('href', '#kontakt');
  });
});

test('an error answer or a lost connection brings back the card with the booking page, phone, e-mail and terms', async ({ page, cal }) => {
  const view = parts(page);

  await test.step('Cal.com answers 500', async () => {
    cal.answers = { 0: 'error', 1: 'error' };
    const release = cal.hold();
    await page.goto('/');
    await expect(view.calendar).toHaveAttribute('aria-busy', 'true');
    release();
    await expectFallback(view);
  });

  await test.step('the request is cut off', async () => {
    cal.answers = { 0: 'abort', 1: 'abort' };
    const before = cal.served(0);
    await page.goto('/');
    await expect.poll(() => cal.served(0)).toBeGreaterThan(before);
    await expectFallback(view);
  });
});

test('back on the tab, an hour booked meanwhile is cleared with a notice', async ({ page, cal }) => {
  const month = cal.month(0);
  const day = date(month, 7);
  const [kept, taken] = [start(month, 7, 8), start(month, 7, 9)];
  cal.answers = { 0: { [day]: [kept, taken] }, 1: {} };
  await page.goto('/');
  const view = parts(page);
  await loaded(view);
  await view.hour(day, taken).click();
  await expect(view.book).toBeVisible();

  cal.answers = { 0: { [day]: [kept] }, 1: {} };
  const before = cal.served(0);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(() => cal.served(0)).toBeGreaterThan(before);

  await expect(view.calendar.getByRole('status')).toHaveText('Ta godzina została właśnie zarezerwowana. Wybierz inną.');
  await expect(view.hours(day)).toHaveText([hourLabel(kept)]);
  await expect(view.hour(day, kept)).toHaveAttribute('aria-pressed', 'false');
  await expect(view.chosen).toHaveCount(0);
  await expect(view.book).toHaveCount(0);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('only the card is there, with a link to each type and the button to the profile, and Cal.com is never asked', async ({ page, cal }) => {
    await page.goto('/');
    const view = parts(page);
    // The links and the button are what expectFallback reads.
    await expectFallback(view);
    expect(bookingPage).toBe('https://cal.com/test-gabinet');
    expect(types.map(typePage)).toEqual(['https://cal.com/test-gabinet/konsultacja-online', 'https://cal.com/test-gabinet/sesja-diagnostyczna']);
    expect(cal.requests).toEqual([]);
  });
});

test('the terms page, the privacy addition and both footers show while the calendar is on', async ({ page }) => {
  await test.step('/regulamin', async () => {
    const response = await page.goto('/regulamin');
    expect(response!.status()).toBe(200);
    const main = page.locator('main');
    await expect(main.getByRole('link', { name: '← Wróć do terminów' })).toHaveAttribute('href', '/#terminy');
    await expect(main.getByRole('heading', { level: 1 })).toHaveText(termsTitle);
    // The details block: the terms text below it has addresses of its own.
    const details = main.locator('p', { has: page.locator('strong', { hasText: firm.nazwa }) });
    await expect(details).toContainText(firm.adres);
    await expect(details).toContainText(`NIP ${firm.nip} · REGON ${firm.regon}`);
    await expect(details.locator('a[href^="mailto:"]')).toBeVisible();
    await expect(details.locator('a[href^="tel:"]')).toBeVisible();
    await expect(main.getByRole('heading', { level: 2, name: termsHeading })).toBeVisible();
    const robots = await page.locator('meta[name="robots"]').evaluateAll((tags) => tags.map((tag) => tag.getAttribute('content')));
    expect(robots.length).toBeGreaterThan(0);
    for (const content of robots) expect(content).toMatch(/noindex/);
    await noHorizontalScroll(page, '/regulamin');
    await axeFindsOnlyTheAgreed(page, '/regulamin');
  });

  await test.step('/prywatnosc', async () => {
    await page.goto('/prywatnosc');
    await expect(page.locator('main h2').last()).toHaveText(privacyHeading);
    await axeFindsOnlyTheAgreed(page, '/prywatnosc');
  });

  for (const path of ['/', '/dla-pacjenta']) {
    await test.step(`the footer of ${path}`, async () => {
      await page.goto(path);
      const footer = page.locator('footer');
      const links = await footer.locator('a').evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute('href')));
      expect(links.indexOf('/regulamin'), path).toBe(links.indexOf('/prywatnosc') + 1);
      await expect(footer.getByRole('link', { name: 'Regulamin', exact: true })).toBeVisible();
      await expect(footer.locator('p')).toHaveText(firmLine);
      await footer.scrollIntoViewIfNeeded();
      await noHorizontalScroll(page, path);
    });
  }
});

/** The calendar with its first free day pressed: two hours on day 7 of this month, one on day 12. */
async function openedOnTwoHours(page: Page, cal: Awaited<ReturnType<typeof fakeCalcom>>) {
  const month = cal.month(0);
  const day = date(month, 7);
  const hours = [start(month, 7, 8), start(month, 7, 9)] as const;
  const later = { [date(month, 12)]: [start(month, 12, 10)] };
  cal.answers = { 0: { [day]: [...hours], ...later }, 1: {} };
  await page.goto('/');
  const view = parts(page);
  await loaded(view);
  return { view, month, day, hours, later };
}

/** The visitor comes back to the tab, and the calendar asks for the month again. */
async function backOnTheTab(page: Page, cal: Awaited<ReturnType<typeof fakeCalcom>>, offset = 0) {
  const before = cal.served(offset);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(() => cal.served(offset)).toBeGreaterThan(before);
}

test('an hour chosen by keyboard and booked meanwhile hands its focus to the notice, not to one outside the calendar', async ({ page, cal }) => {
  const { view, day, hours, later } = await openedOnTwoHours(page, cal);
  const [kept, taken] = hours;
  const notice = view.calendar.getByText('Ta godzina została właśnie zarezerwowana. Wybierz inną.');
  const choose = async () => {
    cal.answers = { 0: { [day]: [kept, taken], ...later }, 1: {} };
    await backOnTheTab(page, cal);
    await view.hour(day, taken).press('Enter');
    await expect(view.hour(day, taken)).toHaveAttribute('aria-pressed', 'true');
    cal.answers = { 0: { [day]: [kept], ...later }, 1: {} };
  };

  await test.step('the focus was on the hour', async () => {
    await choose();
    await expect(view.hour(day, taken)).toBeFocused();
    await backOnTheTab(page, cal);
    await expect(notice).toBeFocused();
  });

  await test.step('the focus was on "Zarezerwuj"', async () => {
    await choose();
    await view.book.focus();
    await backOnTheTab(page, cal);
    await expect(notice).toBeFocused();
  });

  await test.step('the focus had moved on to a link outside the calendar', async () => {
    await choose();
    const outside = page.locator('footer a[href="/regulamin"]');
    await outside.focus();
    await backOnTheTab(page, cal);
    await expect(notice).toBeVisible();
    await expect(outside).toBeFocused();
  });
});

test('a failed refresh hands the calendar’s focus to the card’s booking link, and leaves focus elsewhere alone', async ({ page, cal }) => {
  const { view, day, hours } = await openedOnTwoHours(page, cal);
  const answers = cal.answers;
  const fail = async () => {
    cal.answers = { 0: 'error', 1: 'error' };
    await backOnTheTab(page, cal);
    await expectFallback(view);
  };
  const recover = async () => {
    cal.answers = answers;
    await backOnTheTab(page, cal);
    await loaded(view);
    await expect(view.hours(day)).toHaveText(hours.map(hourLabel));
  };

  await test.step('the focus was in the calendar', async () => {
    await view.day(day).focus();
    await fail();
    await expect(view.fallback).toBeFocused();
  });

  await test.step('the focus was outside it, and the next return to the tab brings the calendar back', async () => {
    await recover();
    const outside = page.locator('footer a[href="/regulamin"]');
    await outside.focus();
    await fail();
    await expect(outside).toBeFocused();
    await recover();
  });
});

test('back on the tab in a new month, the calendar moves to it and asks for it and the next', async ({ page, cal }) => {
  const [following, after] = [cal.month(1), cal.month(2)];
  const { view } = await openedOnTwoHours(page, cal);
  cal.answers = { 1: { [date(following, 12)]: [start(following, 12, 8)] }, 2: { [date(after, 3)]: [start(after, 3, 8)] } };

  await page.clock.setFixedTime(new Date(`${date(following, 2)}T12:00:00Z`));
  await backOnTheTab(page, cal, 2);

  await expect(view.title).toHaveText(monthTitle(following));
  await expect(view.day(date(following, 12))).toHaveAttribute('aria-pressed', 'true');
  await expect(view.prev).toBeDisabled();
  await expect(view.next).toBeEnabled();
  await expect(view.chosen).toHaveCount(0);
});

test('under forced colours the pressed day and hour still stand apart from the free ones', async ({ page, cal, browserName }) => {
  test.skip(browserName !== 'chromium', 'WebKit has no forced colours to emulate');
  await page.emulateMedia({ forcedColors: 'active' });
  const { view, month, day, hours } = await openedOnTwoHours(page, cal);
  await view.hour(day, hours[1]).click();
  // The pointer is left on the pill; move it off so no hover colour is compared.
  await page.mouse.move(0, 0);

  const background = (locator: ReturnType<Parts['day']>) => locator.evaluate((element) => getComputedStyle(element).backgroundColor);
  await expect.poll(async () => (await background(view.day(day))) === (await background(view.day(date(month, 12))))).toBe(false);
  await expect.poll(async () => (await background(view.hour(day, hours[1]))) === (await background(view.hour(day, hours[0])))).toBe(false);
});

test('with reduced motion the days and hours change colour without a transition', async ({ page, cal }) => {
  const { view, day, hours } = await openedOnTwoHours(page, cal);
  const duration = (locator: ReturnType<Parts['day']>) => locator.evaluate((element) => getComputedStyle(element).transitionDuration);
  expect(await duration(view.day(day))).not.toBe('0s');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => duration(view.day(day))).toBe('0s');
  await expect.poll(() => duration(view.hour(day, hours[0]))).toBe('0s');
});

test('a chosen hour, an empty month and the fallback card have no axe finding beyond the agreed', async ({ page, cal }) => {
  await test.step('a chosen hour', async () => {
    const { view, day, hours } = await openedOnTwoHours(page, cal);
    await view.hour(day, hours[0]).click();
    await expect(view.book).toBeVisible();
    await page.locator('#opinie figure[aria-hidden]').first().waitFor({ state: 'attached' });
    await axeFindsOnlyTheAgreed(page, '/ with a chosen hour');
  });

  await test.step('a month without hours', async () => {
    cal.answers = { 0: {}, 1: {} };
    await backOnTheTab(page, cal);
    await expect(parts(page).calendar.getByText(/^Brak wolnych godzin/)).toBeVisible();
    await axeFindsOnlyTheAgreed(page, '/ with an empty month');
  });

  await test.step('the fallback card', async () => {
    cal.answers = { 0: 'error', 1: 'error' };
    await backOnTheTab(page, cal);
    await expectFallback(parts(page));
    await axeFindsOnlyTheAgreed(page, '/ with the fallback card');
  });
});
