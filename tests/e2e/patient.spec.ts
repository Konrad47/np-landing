import { expect, test, type Page } from '@playwright/test';
// What the build wrote: the specs run in Node, which does not load the app's content modules.
import content from '../../src/content/content.generated.json' with { type: 'json' };
import { allTopics } from '../../src/content/shared';

const scales = content.kwestionariusze.kwestionariusze.map(({ identyfikator, temat }) => ({ id: identyfikator, topic: temat }));
const topics = [allTopics, ...new Set(scales.map((scale) => scale.topic))];

const count = (page: Page) => page.getByText(/^Widoczne skale — /);
const cards = (page: Page) => page.locator('article[id]');
const filters = (page: Page) => page.getByRole('group', { name: 'Filtruj według tematu' });
/** The filters appear only once the page runs in the browser. */
const ready = async (page: Page) => {
  await page.goto('/dla-pacjenta');
  await expect(filters(page)).toBeVisible();
};

test('each filter shows its cards, marks its button and announces the count', async ({ page }) => {
  await ready(page);
  await expect(count(page)).toHaveText('Widoczne skale — 10 z 10');
  await expect(count(page)).toHaveAttribute('aria-live', 'polite');
  for (const topic of topics) {
    const expected = scales.filter((scale) => topic === topics[0] || scale.topic === topic);
    await filters(page).getByRole('button', { name: topic, exact: true }).click();
    await expect(filters(page).getByRole('button', { pressed: true })).toHaveText(topic);
    await expect(filters(page).getByRole('button', { pressed: true })).toHaveCount(1);
    await expect(count(page)).toHaveText(`Widoczne skale — ${expected.length} z 10`);
    for (const scale of scales) {
      const card = page.locator(`#${scale.id}`);
      if (expected.includes(scale)) await expect(card).toBeVisible();
      else await expect(card).toBeHidden();
    }
  }
});

test('a link to a hidden card shows every card again and goes to the card', async ({ page }) => {
  await ready(page);
  await filters(page).getByRole('button', { name: 'Lęk i stres', exact: true }).click();
  await expect(page.locator('#pgsi')).toBeHidden();
  await page.evaluate(() => {
    const link = document.createElement('a');
    link.href = '#pgsi';
    link.id = 'test-link';
    link.textContent = 'do PGSI';
    document.body.append(link);
  });
  await page.locator('#test-link').click();
  await expect(count(page)).toHaveText('Widoczne skale — 10 z 10');
  await expect(page.locator('#pgsi')).toBeVisible();
  await expect.poll(() => page.locator('#pgsi').evaluate((card) => card.getBoundingClientRect().top)).toBeLessThan(200);
  await expect(filters(page).getByRole('button', { pressed: true })).toHaveText('Wszystkie');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('all ten cards show, without filters or count, and every download is there', async ({ page, request }) => {
    await page.goto('/dla-pacjenta');
    await expect(cards(page)).toHaveCount(10);
    for (const scale of scales) await expect(page.locator(`#${scale.id}`)).toBeVisible();
    await expect(filters(page)).toBeHidden();
    await expect(page.getByRole('button')).toHaveCount(0);
    await expect(page.locator('[aria-live]')).toHaveText('');
    const downloads = await page.locator('a[download]').evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
    expect(downloads).toHaveLength(11);
    for (const href of downloads) {
      const response = await request.get(href);
      expect(response.status(), href).toBe(200);
      expect(response.headers()['content-type'], href).toContain('application/pdf');
    }
  });
});

test('in forced colours the chosen filter differs from the others', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await ready(page);
  const colours = (name: string) =>
    filters(page)
      .getByRole('button', { name, exact: true })
      .evaluate((button) => {
        const style = getComputedStyle(button);
        return `${style.backgroundColor} ${style.color}`;
      });
  const chosen = await colours('Wszystkie');
  // The wine background of the normal state is replaced by the system colour, not kept.
  expect(chosen).not.toContain('rgb(101, 65, 69)');
  expect(await colours('Lęk i stres')).not.toBe(chosen);
  await filters(page).getByRole('button', { name: 'Lęk i stres', exact: true }).click();
  await expect.poll(() => colours('Lęk i stres')).toBe(chosen);
  await expect.poll(() => colours('Wszystkie')).not.toBe(chosen);
});

test('the filters work from the keyboard alone', async ({ page }) => {
  await ready(page);
  const second = topics[1];
  if (!second) throw new Error('There is no second topic.');
  const button = filters(page).getByRole('button', { name: second, exact: true });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(filters(page).getByRole('button', { pressed: true })).toHaveText(second);
  await expect(button).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(filters(page).getByRole('button', { pressed: true })).toHaveCount(1);
  await expect(filters(page).getByRole('button', { pressed: true })).not.toHaveText(second);
});
