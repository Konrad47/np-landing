import { expect, test, type Page } from '@playwright/test';

declare global {
  interface Window { __animated: Element[] }
}

const staticShape = 'M0 22C250 67 513 50 747 30S1193-7 1440 25V60H0Z';

// Records every element that is animated by the page's scripts.
async function recordAnimations(page: Page) {
  await page.addInitScript(() => {
    window.__animated = [];
    const original = Element.prototype.animate;
    Element.prototype.animate = function (this: Element, ...args: Parameters<Element['animate']>) {
      window.__animated.push(this);
      return original.apply(this, args);
    };
  });
}
const ready = async (page: Page) => {
  await page.goto('/');
  await page.locator('header[data-live]').waitFor({ state: 'attached' });
};
const jump = (page: Page, top: number) => page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
const paths = (page: Page) => page.locator('svg[aria-hidden="true"][viewBox="0 0 1440 60"] path').evaluateAll((all) => all.map((path) => path.getAttribute('d')));
const revealed = (page: Page) => page.evaluate(() => window.__animated.filter((element) => element.hasAttribute('data-reveal')).length);

test('the waves change shape when scrolling down and when scrolling up', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await ready(page);
  const before = await paths(page);
  expect(before.every((d) => d === staticShape || d?.startsWith('M0 24 C'))).toBe(true);
  await jump(page, 1500);
  await expect.poll(() => paths(page)).not.toEqual(before);
  const middle = await paths(page);
  await jump(page, 1800);
  await expect.poll(() => paths(page)).not.toEqual(middle);
  const lower = await paths(page);
  await jump(page, 1500);
  await expect.poll(() => paths(page)).toEqual(middle);
  expect(lower).not.toEqual(middle);
});

test('a block below the view rises in once; visible ones, ones entering from above and the focused one do not', async ({ page }) => {
  test.setTimeout(90_000);
  await recordAnimations(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await ready(page);
  const total = await page.locator('[data-reveal]').count();
  const inViewAtLoad = await page.locator('[data-reveal]').evaluateAll((all) => all.filter((e) => e.getBoundingClientRect().top < innerHeight).length);
  expect(total - inViewAtLoad).toBeGreaterThan(3);
  expect(await revealed(page)).toBe(0);

  // One block below the view comes in from below: it rises, and only once.
  const target = page.locator('[data-reveal]').nth(inViewAtLoad + 1);
  await target.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect.poll(() => revealed(page)).toBeGreaterThanOrEqual(1);
  const afterFirst = await revealed(page);
  await jump(page, 0);
  await target.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(300);
  expect(await revealed(page)).toBe(afterFirst);

  // A block below the view that holds the focus when it arrives stays still.
  const holder = page.locator('[data-reveal]').filter({ has: page.locator('a, summary') }).last();
  await holder.locator('a, summary').first().focus();
  expect(await holder.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  await holder.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(400);
  expect(await holder.evaluate((element) => window.__animated.includes(element))).toBe(false);

  // Scrolling up from the bottom brings blocks in with their top edge above the window: they stay still.
  await page.reload();
  await page.locator('header[data-live]').waitFor({ state: 'attached' });
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await page.waitForTimeout(500);
  const atBottom = await revealed(page);
  // A step of 100 px, one frame apart: every block enters with its top edge above the window.
  await page.evaluate(async () => {
    for (let y = scrollY; y > 0; y -= 100) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    }
  });
  await page.waitForTimeout(300);
  expect(await revealed(page)).toBe(atBottom);
});

test('with reduced motion the waves stay still and nothing rises', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 }, baseURL });
  const page = await context.newPage();
  await recordAnimations(page);
  await ready(page);
  for (const y of [800, 1600, 2400, 3200]) {
    await jump(page, y);
    await page.waitForTimeout(150);
  }
  expect((await paths(page)).every((d) => d === staticShape)).toBe(true);
  expect(await revealed(page)).toBe(0);
  await context.close();
});

// Clicks the summary inside the page and records the details' height every frame for 600 ms.
const slide = (page: Page, selector: string) =>
  page.locator(selector).evaluate(async (summary) => {
    const details = summary.parentElement as HTMLDetailsElement;
    const heights: number[] = [];
    (summary as HTMLElement).click();
    const openRightAfter = details.open;
    const end = performance.now() + 600;
    while (performance.now() < end) {
      heights.push(details.getBoundingClientRect().height);
      await new Promise(requestAnimationFrame);
    }
    return { heights, openRightAfter };
  });

test('a list slides open and shut instead of jumping, and leaves no style behind', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await ready(page);
  const summary = '#faq details:first-of-type > summary';
  await page.locator(summary).scrollIntoViewIfNeeded();
  const closed = await page.locator(summary).evaluate((s) => s.parentElement!.getBoundingClientRect().height);

  const details = page.locator(summary).locator('..');
  const settled = (open: boolean) =>
    expect.poll(() => details.evaluate((d) => `${(d as HTMLDetailsElement).open} ${d.getAttribute('style') ?? ''}`)).toBe(`${open} `);

  const opening = await slide(page, summary);
  await settled(true);
  const open = await details.evaluate((d) => d.getBoundingClientRect().height);
  expect(open).toBeGreaterThan(closed + 20);
  expect(opening.heights.some((h) => h > closed + 2 && h < open - 2)).toBe(true);

  const closing = await slide(page, summary);
  // A closing list stays open until it has slid shut.
  expect(closing.openRightAfter).toBe(true);
  await settled(false);
  expect(await details.evaluate((d) => d.getBoundingClientRect().height)).toBeCloseTo(closed, 0);
  expect(closing.heights.some((h) => h > closed + 2 && h < open - 2)).toBe(true);
});

test('with reduced motion a list opens and shuts at once', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 }, baseURL });
  const page = await context.newPage();
  await ready(page);
  const summary = '#faq details:first-of-type > summary';
  await page.locator(summary).scrollIntoViewIfNeeded();
  const opening = await slide(page, summary);
  expect(opening.openRightAfter).toBe(true);
  expect(new Set(opening.heights).size).toBe(1);
  const closing = await slide(page, summary);
  expect(closing.openRightAfter).toBe(false);
  await context.close();
});
