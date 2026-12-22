import { expect, test } from '@playwright/test';

test('an unknown address shows the 404 page with two working links, status 404 and noindex', async ({ page }) => {
  const response = await page.goto('/nie-ma-takiej-strony');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nie ma takiej strony');
  await expect(page).toHaveTitle('Nie ma takiej strony | Natalia Pisarek');
  // Next adds its own tag to a 404 page; every robots tag on the page must say noindex.
  const robots = await page.locator('meta[name="robots"]').evaluateAll((tags) => tags.map((tag) => tag.getAttribute('content')));
  expect(robots.length).toBeGreaterThan(0);
  for (const content of robots) expect(content).toContain('noindex');
  await expect(page.getByText('Błąd 404')).toBeVisible();
  await expect(page.locator('main').getByRole('link', { name: 'Kontakt' })).toHaveAttribute('href', '/#kontakt');

  await page.locator('main').getByRole('link', { name: 'Kontakt' }).click();
  await expect(page).toHaveURL(/\/#kontakt$/);
  await page.goBack();
  await page.locator('main').getByRole('link', { name: 'Strona główna' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Nie ma takiej strony');
});
