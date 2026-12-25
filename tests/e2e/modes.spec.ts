import { expect, test } from '@playwright/test';
// What the build wrote: the specs run in Node, which does not load the app's content modules.
import generated from '../../src/content/content.generated.json' with { type: 'json' };
import type { Content } from '../../src/content/shared';

// Typed through the content model: with no article published, the JSON's own type would be `never[]`
// and `next build`, which type-checks the specs too, would fail.
const content = generated as unknown as Pick<Content, 'articles' | 'articleTopics'>;

const phone = { width: 390, height: 844 };
const desktop = { width: 1280, height: 800 };
const cards = ['asrs', 'aq', 'phq-9', 'mdq', 'itq', 'oci', 'bsl-23', 'lsas', 'dudit', 'pgsi'];
const article = content.articles[0]!;
const articlePath = `/artykuly/${article.adres}`;

test('without JavaScript the text, 15 reviews, ten cards, the articles and the navigation are usable at every width', async ({ browser, baseURL }) => {
  for (const viewport of [phone, desktop]) {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport, baseURL });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('#opinie figure')).toHaveCount(15);
    for (const review of await page.locator('#opinie figure').all()) await expect(review).toBeVisible();
    for (const label of ['Poprzednia opinia', 'Następna opinia']) await expect(page.getByRole('button', { name: label })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Menu główne' })).toBeHidden();
    for (const link of await page.locator('header nav a').all()) await expect(link).toBeVisible();
    await expect(page.locator('header nav a')).toHaveCount(7);
    await expect(page.locator('#artykuly article')).toHaveCount(3);
    await expect(page.locator('dl[aria-label="Moje doświadczenie"]')).toContainText('3000');
    await expect(page.locator('dl[aria-label="Moje doświadczenie"]')).toContainText('1000');

    await page.goto('/dla-pacjenta');
    await expect(page.locator('[aria-label="Filtruj według tematu"]')).toBeHidden();
    for (const id of cards) await expect(page.locator('#' + id)).toBeVisible();
    await expect(page.locator('a[download]')).not.toHaveCount(0);

    await page.goto('/artykuly');
    await expect(page.locator('[aria-label="Filtruj według tematu"]')).toBeHidden();
    await expect(page.locator('main article')).toHaveCount(content.articles.length);
    for (const card of await page.locator('main article').all()) await expect(card).toBeVisible();
    await page.goto(articlePath);
    await expect(page.locator('main h1')).toHaveText(article.tytul);
    await expect(page.locator('main figure img')).toBeVisible();
    await expect(page.locator('main article h2').first()).toBeVisible();
    await context.close();
  }
});

test('in print the header is left out and all reviews and the final numbers are shown', async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto('/');
  await page.locator('#opinie figure[aria-hidden]').first().waitFor({ state: 'attached' });
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('header').first()).toBeHidden();
  await expect(page.locator('#opinie figure')).toHaveCount(15);
  for (const review of await page.locator('#opinie figure').all()) {
    await expect(review).toBeVisible();
    await expect(review).toHaveCSS('opacity', '1');
  }
  const figures = page.locator('dl[aria-label="Moje doświadczenie"]');
  await expect(figures).toContainText('3000');
  await expect(figures).toContainText('1000');
  expect(await figures.evaluate((list) => (list as HTMLElement).innerText)).toMatch(/3000[\s\S]*1000/);
});

test('in print the list and an article leave out the header and show every card, the cover and the whole text', async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto('/artykuly');
  await expect(page.getByRole('group', { name: 'Filtruj według tematu' })).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('header').first()).toBeHidden();
  await expect(page.locator('main article')).toHaveCount(content.articles.length);
  for (const card of await page.locator('main article').all()) {
    await expect(card).toBeVisible();
    await expect(card).toHaveCSS('opacity', '1');
  }

  await page.emulateMedia({ media: 'screen' });
  await page.goto(articlePath);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('header').first()).toBeHidden();
  await expect(page.locator('main h1')).toHaveText(article.tytul);
  await expect(page.locator('main figure img')).toBeVisible();
  await expect(page.getByText(article.wstep, { exact: true })).toBeVisible();
  for (const heading of await page.locator('main article h2').all()) await expect(heading).toBeVisible();
});

test('in forced colours the menu bars, plus signs, chosen filter, brand and signature stay visible', async ({ browser, baseURL }, info) => {
  test.skip(info.project.name === 'phone', 'WebKit has no forced-colours emulation');
  const context = await browser.newContext({ forcedColors: 'active', viewport: phone, baseURL });
  const page = await context.newPage();
  const style = (selector: string, property: string, pseudo?: string) =>
    page.locator(selector).first().evaluate((element, [name, after]) => getComputedStyle(element, after)[name as 'color'], [property, pseudo ?? null] as const);
  // A system colour as the browser resolves it right now.
  const system = (name: string) => page.evaluate((value) => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.color = value;
    const resolved = getComputedStyle(probe).color;
    probe.remove();
    return resolved;
  }, name);

  await page.goto('/');
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
  expect(await style('button[aria-label="Menu główne"] span', 'backgroundColor')).toBe(await system('ButtonText'));
  expect(await style('header a[href="#start"] span', 'color')).toBe(await system('CanvasText'));
  expect(await style('#faq summary', 'color', '::after')).toBe(await system('CanvasText'));
  expect(await style('[class*="signature"]', 'backgroundImage')).toBe('none');
  expect(await style('[class*="signature"]', 'color')).toBe(await system('CanvasText'));

  await page.goto('/dla-pacjenta');
  const pressed = page.locator('button[aria-pressed="true"]').first();
  await expect(pressed).toBeVisible();
  expect(await pressed.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe(await system('Highlight'));
  expect(await pressed.evaluate((element) => getComputedStyle(element).color)).toBe(await system('HighlightText'));

  // The list's chosen filter, and the topics of a card and an article, which are framed by a border.
  await page.goto('/artykuly');
  const chosen = page.locator('button[aria-pressed="true"]').first();
  await expect(chosen).toBeVisible();
  expect(await chosen.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe(await system('Highlight'));
  expect(await chosen.evaluate((element) => getComputedStyle(element).color)).toBe(await system('HighlightText'));
  for (const path of ['/artykuly', articlePath]) {
    await page.goto(path);
    const topic = page.locator('main article li, main [class*="meta"] li').first();
    expect(await topic.evaluate((element) => getComputedStyle(element).color), path).toBe(await system('CanvasText'));
    expect(await topic.evaluate((element) => getComputedStyle(element).borderTopStyle), path).not.toBe('none');
  }
  await context.close();
});

test('the fade between pages runs in Chromium and is off with reduced motion', async ({ browser, baseURL }, info) => {
  test.skip(info.project.name === 'phone', 'The fade is checked in Chromium');
  // The fade is skipped now and then in headless Chromium, so a run of navigations must show it at least once.
  const reveals = async (reducedMotion: 'reduce' | 'no-preference', rounds: number) => {
    const context = await browser.newContext({ reducedMotion, viewport: desktop, baseURL });
    const page = await context.newPage();
    await page.addInitScript(() => {
      addEventListener('pagereveal', (event) => {
        const run = (event as Event & { viewTransition?: unknown }).viewTransition ? 1 : 0;
        sessionStorage.setItem('fades', String(Number(sessionStorage.getItem('fades') ?? 0) + run));
      });
    });
    await page.goto('/');
    for (let round = 0; round < rounds; round++) {
      await page.locator('header nav a[href="/dla-pacjenta"]').first().click();
      await expect(page).toHaveURL(/\/dla-pacjenta$/);
      await page.locator('header a[href="/"]').first().click();
      await expect(page).toHaveURL(/\/$/);
      if (reducedMotion === 'no-preference') {
        if (Number(await page.evaluate(() => sessionStorage.getItem('fades') ?? 0)) > 0) break;
      }
    }
    const fades = Number(await page.evaluate(() => sessionStorage.getItem('fades') ?? 0));
    await context.close();
    return fades;
  };
  expect(await reveals('no-preference', 8)).toBeGreaterThan(0);
  expect(await reveals('reduce', 3)).toBe(0);
});
