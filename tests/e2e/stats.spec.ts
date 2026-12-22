import { expect, test, type Page } from '@playwright/test';

type Entry = { item: number; at: number; shown: string; heard: string; width: number; height: number };
declare global {
  interface Window { __entries: Entry[]; __rises: number[] }
}

const finals = [3000, 1000];
const list = (page: Page) => page.locator('dl[aria-label="Moje doświadczenie"]');

/**
 * Notes, frame by frame, every change of the counted figures: what is shown ("rest" for plain text,
 * otherwise the moving digits), what is left for screen readers, and the size. Also counts the rises.
 */
async function record(page: Page) {
  await page.addInitScript(() => {
    window.__entries = [];
    window.__rises = [0, 0, 0];
    const figures = () => [...document.querySelectorAll<HTMLElement>('dl[aria-label="Moje doświadczenie"] dd')];
    const last: string[] = [];
    const look = () => {
      figures().slice(0, 2).forEach((dd, item) => {
        const flow = dd.querySelector('number-flow-react');
        const digits = [...(flow?.shadowRoot?.querySelectorAll<HTMLElement>('.digit:not([inert])') ?? [])];
        const shown = flow ? digits.map((digit) => digit.style.getPropertyValue('--current')).join('') : 'rest';
        const copy = dd.cloneNode(true) as Element;
        copy.querySelectorAll('[aria-hidden="true"]').forEach((hidden) => hidden.remove());
        const heard = copy.textContent;
        const text = document.createRange();
        text.selectNodeContents(dd);
        const width = Math.round(text.getBoundingClientRect().width);
        const height = dd.offsetHeight;
        const key = JSON.stringify([shown, heard, width, height]);
        if (last[item] === key) return;
        last[item] = key;
        window.__entries.push({ item, at: performance.now(), shown, heard, width, height });
      });
    };
    // At every change of the page as well, so the start is noted before its first frame is drawn.
    new MutationObserver(look).observe(document, { subtree: true, childList: true });
    const everyFrame = () => {
      look();
      requestAnimationFrame(everyFrame);
    };
    everyFrame();
    document.addEventListener('animationstart', (event) => {
      const item = event.target instanceof Element ? figures().findIndex((dd) => dd === event.target) : -1;
      if (item >= 0) window.__rises[item] = (window.__rises[item] ?? 0) + 1;
    });
  });
}
const entries = (page: Page, item: number) => page.evaluate((n) => window.__entries.filter((entry) => entry.item === n), item);
/** The steps one figure went through, each once in a row. */
const steps = async (page: Page, item: number) =>
  (await entries(page, item)).map((entry) => entry.shown).filter((shown, index, all) => shown !== all[index - 1]);

const open = async (page: Page) => {
  await page.goto('/');
  await page.locator('header[data-live]').waitFor({ state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
};
/** Scrolls until this share of the item's height shows above the lower edge of the window. */
const show = (page: Page, item: number, share: number) =>
  list(page).locator('> div').nth(item).evaluate((element, part) => {
    const box = element.getBoundingClientRect();
    window.scrollTo({ top: scrollY + box.top + box.height * part - innerHeight, behavior: 'instant' });
  }, share);
const leave = (page: Page) => page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
/** Two frames for the observers and one for React. */
const settle = (page: Page) =>
  page.evaluate(async () => {
    for (let frame = 0; frame < 3; frame++) await new Promise((done) => requestAnimationFrame(done));
  });

test('a counter starts at 25% visible, goes from 1 to the final number and does not restart on partial scrolling', async ({ page }) => {
  await record(page);
  await open(page);
  for (const [item, final] of finals.entries()) {
    await leave(page);
    await settle(page);
    const before = (await steps(page, item)).length;
    await show(page, item, 0.15);
    await settle(page);
    expect(await steps(page, item)).toHaveLength(before);
    await show(page, item, 0.4);
    const whole = [...(await steps(page, item)).slice(0, before), '1', String(final), 'rest'];
    await expect.poll(() => steps(page, item)).toEqual(whole);

    const run = (await entries(page, item)).slice(-3);
    const at = (shown: string) => run.find((entry) => entry.shown === shown)?.at ?? NaN;
    // 300 ms and 2300 ms; the upper limit leaves room for a slow machine.
    expect(at(String(final)) - at('1')).toBeGreaterThan(280);
    expect(at('rest') - at('1')).toBeGreaterThan(2550);
    expect(at('rest') - at('1')).toBeLessThan(4000);

    // Partly out and back in: nothing starts again.
    for (const share of [0.1, 0.6, 0.1, 1]) {
      await show(page, item, share);
      await settle(page);
    }
    expect(await steps(page, item)).toEqual(whole);
  }
});

test('counters and figures run again after leaving the view completely', async ({ page }) => {
  await record(page);
  await open(page);
  const rises = () => page.evaluate(() => window.__rises);
  await show(page, 2, 1);
  await expect.poll(rises).toEqual([1, 1, 1]);
  const timing = await list(page).locator('dd').evaluateAll((all) =>
    all.map((figure) => [getComputedStyle(figure).animationDuration, getComputedStyle(figure).animationDelay]),
  );
  expect(timing).toEqual([['0.85s', '0s'], ['0.85s', '0.1s'], ['0.85s', '0.2s']]);
  // Left in the middle of counting: back to plain text at once, then from 1 again.
  await expect.poll(() => steps(page, 0)).toEqual(['rest', '1', '3000']);
  await leave(page);
  await expect.poll(() => steps(page, 0)).toEqual(['rest', '1', '3000', 'rest']);
  await show(page, 2, 1);
  await expect.poll(rises).toEqual([2, 2, 2]);
  await expect.poll(() => steps(page, 0)).toEqual(['rest', '1', '3000', 'rest', '1', '3000', 'rest']);
});

test('screen readers and print always get the final numbers, and the figure keeps its size', async ({ page }) => {
  await record(page);
  await open(page);
  await show(page, 1, 1);
  for (const [item, final] of finals.entries()) {
    await expect.poll(() => steps(page, item)).toEqual(['rest', '1', String(final)]);
  }
  // Stopped in the middle, so that the print view is certainly taken while the digits are moving.
  await list(page).locator('number-flow-react').evaluateAll((all) =>
    all.forEach((flow) => flow.shadowRoot?.getAnimations().forEach((animation) => animation.pause())),
  );
  await page.emulateMedia({ media: 'print' });
  await expect(list(page).locator('number-flow-react')).toHaveCount(2);
  for (const [item, final] of finals.entries()) {
    const figure = list(page).locator('dd').nth(item);
    await expect(figure.locator('number-flow-react')).toBeHidden();
    const number = figure.getByText(String(final), { exact: true });
    await expect(number).toBeVisible();
    expect(await number.evaluate((element) => getComputedStyle(element).opacity)).toBe('1');
    expect(await figure.evaluate((element) => getComputedStyle(element).opacity)).toBe('1');
  }
  await page.emulateMedia({ media: null });
  for (const [item, final] of finals.entries()) {
    // The last note at rest is from just before the digits, with the fonts loaded.
    const all = await entries(page, item);
    expect([...new Set(all.map((entry) => entry.heard))]).toEqual([`ponad ${final}`]);
    const atRest = all.filter((entry) => entry.shown === 'rest').at(-1);
    for (const entry of all.filter(({ shown }) => shown !== 'rest')) {
      expect(entry.height).toBe(atRest?.height);
      expect(Math.abs(entry.width - (atRest?.width ?? 0))).toBeLessThanOrEqual(1);
    }
  }
});

test('with reduced motion the numbers are final from the start and nothing rises', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await record(page);
  await open(page);
  for (const item of [0, 1, 2]) {
    await show(page, item, 1);
    await settle(page);
  }
  // Longer than the wait before counting.
  await page.waitForTimeout(500);
  expect(await steps(page, 0)).toEqual(['rest']);
  expect(await steps(page, 1)).toEqual(['rest']);
  expect(await page.evaluate(() => window.__rises)).toEqual([0, 0, 0]);
  await expect(list(page).locator('dd')).toHaveText(['ponad 3000', 'ponad 1000', 'od 2022 r.']);
});
