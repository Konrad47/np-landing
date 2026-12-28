import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

// The test build lays tests/fixtures/form-on.ndjson over the seed: Opinie, FAQ, Terminy and Dla pacjenta
// are switched off, and the seed already has Regulamin off. This is the mockup screen
// `strona-glowna-ukryte-czesci`.
const root = join(import.meta.dirname, '../..');
const texts = JSON.parse(readFileSync(join(root, 'tests/fixtures/new-texts.json'), 'utf8')) as {
  articles: { article: { path: string } };
};

const hiddenSections = ['opinie', 'faq', 'terminy'];
const hiddenPages = ['/dla-pacjenta', '/regulamin'];
const pages = ['/', '/prywatnosc', '/artykuly', texts.articles.article.path, '/nie-ma-takiej-strony'];

/** Every `href` on the page that leads, on this site, to a hidden section or page. */
async function linksToHiddenParts(page: Page): Promise<string[]> {
  const hrefs = await page.locator('[href]').evaluateAll((elements) => elements.map((element) => element.getAttribute('href') ?? ''));
  return hrefs.filter((href) => {
    const url = new URL(href, page.url());
    if (url.origin !== new URL(page.url()).origin) return false;
    const path = url.pathname.replace(/\/$/, '') || '/';
    if (hiddenPages.some((hidden) => path === hidden || path.startsWith(`${hidden}/`))) return true;
    return path === '/' && hiddenSections.includes(url.hash.slice(1));
  });
}

test('the home page leaves out the hidden sections, and its menu, footer and hero button skip them', async ({ page }) => {
  await page.goto('/');
  for (const id of hiddenSections) await expect(page.locator(`#${id}`), id).toHaveCount(0);
  await expect(page.locator('#kontakt')).toBeVisible();

  const menu = page.locator('header nav#menu a');
  expect(await menu.allTextContents()).toEqual(['O mnie', 'Jak pomagam', 'Diagnoza ADHD', 'Artykuły']);

  const footer = page.locator('footer');
  await expect(footer.getByRole('link', { name: 'Dla pacjenta' })).toHaveCount(0);
  expect(await footer.locator('a').evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute('href')))).toEqual([
    '#start',
    '/artykuly',
    'https://www.instagram.com/psychologowanko/',
    '/prywatnosc',
    '#start',
  ]);

  await expect(page.getByRole('link', { name: 'Umów wizytę' })).toHaveAttribute('href', '#kontakt');
});

test('the hidden patient page answers 404', async ({ page }) => {
  const response = await page.goto('/dla-pacjenta');
  expect(response?.status()).toBe(404);
});

test('no link on the home page or any subpage leads to a hidden part', async ({ page }) => {
  for (const path of pages) {
    await page.goto(path);
    expect(await linksToHiddenParts(page), path).toEqual([]);
  }
});
