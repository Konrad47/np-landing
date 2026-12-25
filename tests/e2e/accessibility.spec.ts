import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
// What the build wrote: the specs run in Node, which does not load the app's content modules.
import generated from '../../src/content/content.generated.json' with { type: 'json' };
import type { Content } from '../../src/content/shared';

// Typed through the content model: with no article published, the JSON's own type would be `never[]`
// and `next build`, which type-checks the specs too, would fail.
const content = generated as unknown as Pick<Content, 'articles' | 'articleTopics'>;

// The one agreed exception: the contrast of the two rose labels above the headings of #adhd and #terminy.
// Axe names an element by its path, so these are exactly the two paths it reports for them.
const agreedRule = 'color-contrast';
const agreedLabels = [
  '#adhd > .split.wrap > div[data-reveal="true"]:nth-child(1) > .eyebrow',
  '#terminy > .split.wrap > div[data-reveal="true"]:nth-child(1) > .eyebrow',
];

test('axe finds nothing on the six pages, apart from the contrast of the two agreed labels', async ({ page }) => {
  const article = `/artykuly/${content.articles[0]!.adres}`;
  for (const path of ['/', '/dla-pacjenta', '/prywatnosc', '/artykuly', article, '/nie-ma-takiej-strony']) {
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
