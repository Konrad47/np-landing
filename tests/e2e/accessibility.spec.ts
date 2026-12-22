import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// The one agreed exception: the contrast of the two rose labels above the headings of #adhd and #terminy.
// Axe names an element by its path, so these are exactly the two paths it reports for them.
const agreedRule = 'color-contrast';
const agreedLabels = [
  '#adhd > .split.wrap > div[data-reveal="true"]:nth-child(1) > .eyebrow',
  '#terminy > .split.wrap > div[data-reveal="true"]:nth-child(1) > .eyebrow',
];

test('axe finds nothing on the four pages, apart from the contrast of the two agreed labels', async ({ page }) => {
  for (const path of ['/', '/dla-pacjenta', '/prywatnosc', '/nie-ma-takiej-strony']) {
    await page.goto(path);
    await page.locator('main').waitFor();
    if (path === '/') await page.locator('#opinie figure[aria-hidden]').first().waitFor({ state: 'attached' });
    // Counting digits and the page fade change colours while they run.
    await page.waitForFunction(() =>
      document.getAnimations().every((animation) => animation.playState === 'finished' || animation.effect?.getComputedTiming().iterations === Infinity),
    );

    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    const found = violations.flatMap((violation) => violation.nodes.map((node) => ({ rule: violation.id, target: node.target.join(' ') })));
    const left = found.filter((item) => !(item.rule === agreedRule && agreedLabels.includes(item.target)));
    expect(left, path).toEqual([]);
  }
});
