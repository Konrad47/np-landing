import { expect, test, type Page } from '@playwright/test';

const jump = (page: Page, top: number) => page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
const ready = async (page: Page) => {
  await page.goto('/');
  await page.locator('header[data-live]').waitFor({ state: 'attached' });
};

test('the header gets its dark background and lower height after 24 px and loses them at the top', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || /hydrat/i.test(message.text())) problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  await page.setViewportSize({ width: 1280, height: 800 });
  await ready(page);
  const header = page.locator('header');
  const topbar = header.locator('div').first();
  await expect(header).toHaveCSS('position', 'fixed');
  await expect(header).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await jump(page, 20);
  await expect(header).not.toHaveAttribute('data-scrolled', '');
  await jump(page, 30);
  await expect(header).toHaveAttribute('data-scrolled', '');
  await expect(header).toHaveCSS('background-color', /^rgba\(7[58], 4[27], 4[61], 0\.(76|85)\)$/);
  await expect(topbar).toHaveCSS('height', '74px');
  await jump(page, 0);
  await expect(header).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(topbar).not.toHaveCSS('height', '74px');
  expect(problems).toEqual([]);
});

test('the menu opens from its button and closes on Escape, a click outside, a chosen link and focus leaving', async ({ page }, info) => {
  // The phone project runs at 390 px, the desktop one at 820 px.
  await page.setViewportSize(info.project.name === 'phone' ? { width: 390, height: 844 } : { width: 820, height: 1180 });
  await ready(page);
  const toggle = page.getByRole('button', { name: 'Menu główne' });
  const menu = page.locator('#menu');
  const open = async () => {
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(menu).toBeVisible();
  };
  const closed = async () => {
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(menu).toBeHidden();
  };
  await expect(menu).toBeHidden();

  await open();
  await page.keyboard.press('Escape');
  await closed();
  await expect(toggle).toBeFocused();

  await open();
  await page.mouse.click(2, 300);
  await closed();

  await open();
  await menu.getByRole('link', { name: 'O mnie' }).click();
  await closed();

  await open();
  await page.locator('.skip').focus();
  await closed();
});

test('the delivered HTML hides no text', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).not.toMatch(/style="[^"]*(opacity|visibility|display)\s*:/i);
  expect(html).not.toMatch(/\saria-hidden="true"[^>]*>[^<]*[A-Za-zĄĘŚ]{4}/);
  // The text blocks that rise in are all there, whole.
  expect(html.match(/data-reveal/g)?.length ?? 0).toBeGreaterThanOrEqual(8);
  expect(html.match(/<figure[ >]/g)?.length ?? 0).toBeGreaterThanOrEqual(15);
  expect(html).toContain('W drodze');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the header stays at the top, every menu link is visible, and printing leaves the header out', async ({ page }) => {
    for (const width of [390, 820, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const header = page.locator('header');
      await expect(header).toHaveCSS('position', 'absolute');
      for (const name of ['O mnie', 'Jak pomagam', 'Diagnoza ADHD', 'Opinie', 'Dla pacjenta', 'FAQ']) {
        await expect(page.locator('#menu').getByRole('link', { name })).toBeVisible();
      }
      await expect(page.getByRole('button', { name: 'Menu główne' })).toBeHidden();
      await page.keyboard.press('End');
      await expect.poll(async () => (await header.boundingBox())?.y ?? 0).toBeLessThan(0);
    }
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('header')).toBeHidden();
  });
});
