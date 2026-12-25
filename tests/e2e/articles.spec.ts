import { expect, test, type Page } from '@playwright/test';
// What the build wrote: the specs run in Node, which does not load the app's content modules.
import generated from '../../src/content/content.generated.json' with { type: 'json' };
import type { Content } from '../../src/content/shared';

// Typed through the content model: with no article published, the JSON's own type would be `never[]`
// and `next build`, which type-checks the specs too, would fail.
const content = generated as unknown as Pick<Content, 'articles' | 'articleTopics'>;
import { allTopics, polishDate } from '../../src/content/shared';

// Newest first, as the site lists them; the same date falls back to the title.
const articles = [...content.articles].sort((a, b) => b.data.localeCompare(a.data) || a.tytul.localeCompare(b.tytul, 'pl'));
const topicOrder = content.articleTopics.map((topic) => topic.nazwa);
const usedTopics = topicOrder.filter((name) => articles.some((article) => article.tematy.includes(name)));
// Two topics that together show more than either alone and fewer than all: the case where "any" matters.
const shownBy = (chosen: string[]) => articles.filter((article) => article.tematy.some((topic) => chosen.includes(topic)));
const pair = usedTopics
  .flatMap((a, i) => usedTopics.slice(i + 1).map((b) => [a, b]))
  .find((two) => shownBy(two).length < articles.length && two.every((one) => shownBy([one]).length < shownBy(two).length));

const list = (page: Page) => page.locator('section[aria-label="Lista artykułów"]');
const cards = (page: Page) => list(page).locator('article');
const filters = (page: Page) => page.getByRole('group', { name: 'Filtruj według tematu' });
const count = (page: Page) => page.getByText(/^Widoczne artykuły — /);
const card = (page: Page, title: string) => cards(page).filter({ has: page.getByRole('heading', { level: 2, name: title, exact: true }) });

test('the cards are in date order, newest first, each with its Polish date and topics', async ({ page }) => {
  await page.goto('/artykuly');
  await expect(filters(page)).toBeVisible();
  await expect(count(page)).toHaveText(`Widoczne artykuły — ${articles.length} z ${articles.length}`);
  await expect(cards(page).locator('h2')).toHaveText(articles.map((article) => article.tytul));
  await expect(cards(page).locator('time')).toHaveText(articles.map((article) => polishDate(article.data)));
  expect(await cards(page).locator('time').evaluateAll((times) => times.map((time) => time.getAttribute('datetime')))).toEqual(articles.map((a) => a.data));
  for (const article of articles) await expect(card(page, article.tytul).locator('li')).toHaveText(article.tematy);
  // One button per topic in use, in Natalia's order, after "Wszystkie".
  await expect(filters(page).getByRole('button')).toHaveText([allTopics, ...usedTopics]);
});

test('two topics on at once show the articles with either, the count follows, and "Wszystkie" clears both', async ({ page }) => {
  if (!pair) throw new Error('The seed has no two topics that together show some but not all articles.');
  await page.goto('/artykuly');
  await expect(filters(page)).toBeVisible();
  const all = filters(page).getByRole('button', { name: allTopics, exact: true });
  await expect(all).toHaveAttribute('aria-pressed', 'true');
  await expect(count(page)).toHaveAttribute('aria-live', 'polite');

  for (const topic of pair) await filters(page).getByRole('button', { name: topic, exact: true }).click();
  await expect(filters(page).getByRole('button', { pressed: true })).toHaveText(pair);
  await expect(all).toHaveAttribute('aria-pressed', 'false');
  const expected = shownBy(pair);
  await expect(count(page)).toHaveText(`Widoczne artykuły — ${expected.length} z ${articles.length}`);
  for (const article of articles) {
    if (expected.includes(article)) await expect(card(page, article.tytul)).toBeVisible();
    else await expect(card(page, article.tytul)).toBeHidden();
  }

  await all.click();
  await expect(filters(page).getByRole('button', { pressed: true })).toHaveText([allTopics]);
  await expect(count(page)).toHaveText(`Widoczne artykuły — ${articles.length} z ${articles.length}`);
  for (const article of articles) await expect(card(page, article.tytul)).toBeVisible();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('all cards show, without filter buttons or a count', async ({ page }) => {
    await page.goto('/artykuly');
    await expect(cards(page)).toHaveCount(articles.length);
    for (const article of articles) await expect(card(page, article.tytul)).toBeVisible();
    await expect(filters(page)).toBeHidden();
    await expect(page.getByRole('button')).toHaveCount(0);
    await expect(page.locator('[aria-live]')).toHaveText('');
  });
});

test('an article page shows its band, cover, lead, body and end block, and both back links lead to the list', async ({ page }) => {
  const article = articles[0]!;
  await page.goto('/artykuly');
  await card(page, article.tytul).getByRole('link', { name: article.tytul, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/artykuly/${article.adres}$`));

  const main = page.locator('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(article.tytul);
  await expect(page).toHaveTitle(new RegExp(`^${article.tytul.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
  await expect(main.locator('time').first()).toHaveText(polishDate(article.data));
  for (const topic of article.tematy) await expect(main.getByText(topic, { exact: true }).first()).toBeVisible();
  const cover = main.locator('figure img');
  await expect(cover).toHaveAttribute('alt', article.opisOkladki);
  await expect.poll(() => cover.evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(main.getByText(article.wstep, { exact: true })).toBeVisible();
  await expect(main.locator('article h2').first()).toBeVisible();
  await expect(main.getByRole('link', { name: 'Umów wizytę' })).toHaveAttribute('href', '/#terminy');

  const back = main.getByRole('link', { name: 'Artykuły', exact: true });
  const allArticles = main.getByRole('link', { name: 'Wszystkie artykuły', exact: true });
  await expect(back).toHaveAttribute('href', '/artykuly');
  await expect(allArticles).toHaveAttribute('href', '/artykuly');
  await back.click();
  await expect(page).toHaveURL(/\/artykuly$/);
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`/artykuly/${article.adres}$`));
  await allArticles.click();
  await expect(page).toHaveURL(/\/artykuly$/);
  await expect(cards(page)).toHaveCount(articles.length);
});

test('the home page shows the three newest articles between Opinie and FAQ, with a link to all of them', async ({ page }) => {
  await page.goto('/');
  const teaser = page.locator('section#artykuly');
  await expect(teaser.locator('article h3')).toHaveText(articles.slice(0, 3).map((article) => article.tytul));
  await expect(teaser.getByRole('link', { name: 'Wszystkie artykuły' })).toHaveAttribute('href', '/artykuly');
  const ids = await page.locator('main > section[id]').evaluateAll((sections) => sections.map((section) => section.id));
  expect(ids.slice(ids.indexOf('opinie'), ids.indexOf('opinie') + 3)).toEqual(['opinie', 'artykuly', 'faq']);
  await teaser.getByRole('link', { name: 'Wszystkie artykuły' }).click();
  await expect(page).toHaveURL(/\/artykuly$/);
});

test('every picture of the home page, the list and an article comes from the site itself', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const pictures: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'image') pictures.push(request.url());
  });
  for (const path of ['/', '/artykuly', `/artykuly/${articles[0]!.adres}`]) {
    await page.goto(path);
    await page.locator('main').waitFor();
    // Scroll to the bottom and back, so every lazy picture loads.
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
        window.scrollTo({ top: y, behavior: 'instant' });
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      }
    });
    await page.waitForLoadState('networkidle');
  }
  const covers = pictures.filter((url) => new URL(url).pathname.startsWith('/img/artykuly/'));
  expect(covers.length, 'the covers were requested').toBeGreaterThanOrEqual(articles.length);
  expect(pictures.filter((url) => !url.startsWith('data:') && new URL(url).origin !== origin)).toEqual([]);
});

test('a click on a card away from its links opens the article', async ({ page }) => {
  const article = articles[0]!;
  await page.goto('/artykuly');
  await expect(filters(page)).toBeVisible();
  // The title's link is stretched over the card, so the cover is clicked through it.
  const cover = card(page, article.tytul).locator('img');
  // A raw mouse click works only inside the window; on a phone the first cover starts below it.
  await cover.scrollIntoViewIfNeeded();
  const box = (await cover.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page).toHaveURL(new RegExp(`/artykuly/${article.adres}$`));
});

test('at 320 px neither the list nor an article is wider than the window', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of ['/artykuly', ...articles.map((article) => `/artykuly/${article.adres}`)]) {
    await page.goto(path);
    await page.locator('main').waitFor();
    // Measured element by element: a clipped overflow would leave the document's own width as it is.
    const outside = await page.locator('main h1, main h2, main p, main li, main button, main img, main article').evaluateAll((elements) =>
      elements
        .filter((element) => element.getBoundingClientRect().left < -1 || element.getBoundingClientRect().right > document.documentElement.clientWidth + 1)
        .map((element) => `${element.tagName} ${element.textContent?.slice(0, 40)}`),
    );
    expect(outside, path).toEqual([]);
  }
});

test('the lists in an article show their bullets and numbers', async ({ page }) => {
  const markers: Record<string, string[]> = { bullet: [], number: [] };
  for (const article of articles) {
    const kinds = new Set(article.tresc.flatMap((block) => (block.listItem ? [block.listItem] : [])));
    if (kinds.size === 0) continue;
    await page.goto(`/artykuly/${article.adres}`);
    for (const kind of kinds) {
      const item = page.locator(`main article ${kind === 'bullet' ? 'ul' : 'ol'} > li`).last();
      markers[kind]!.push(await item.evaluate((element) => `${getComputedStyle(element).display} ${getComputedStyle(element).listStyleType}`));
    }
  }
  expect(markers.bullet!.length, 'the seed has a bullet list').toBeGreaterThan(0);
  for (const marker of markers.bullet!) expect(marker).toBe('list-item disc');
  for (const marker of markers.number!) expect(marker).toBe('list-item decimal');
});

test('no label of the seven-link menu wraps, just above each width where the header changes', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'The menu is a row only on wide screens');
  for (const width of [961, 1000, 1061, 1100, 1221, 1260, 1301, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const links = page.locator('header nav a');
    await expect(links).toHaveCount(7);
    const wrapped = await links.evaluateAll((elements) =>
      elements
        .filter((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const tops = [...range.getClientRects()].map((rect) => rect.top);
          return tops.length === 0 || Math.max(...tops) - Math.min(...tops) > 8;
        })
        .map((element) => element.textContent),
    );
    expect(wrapped, `${width} px`).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width} px`).toBeLessThanOrEqual(0);
  }
});

test('on a phone the list title stays one word, while a separate accent word still gets its own line', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const lines = () =>
    page.locator('h1').evaluate((heading) => {
      const range = document.createRange();
      range.selectNodeContents(heading);
      return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
    });
  await page.goto('/artykuly');
  await expect(page.locator('h1')).toHaveText('Artykuły');
  expect(await lines()).toBe(1);
  await page.goto('/dla-pacjenta');
  expect(await page.locator('h1 em').evaluate((em) => getComputedStyle(em).display)).toBe('block');
});
