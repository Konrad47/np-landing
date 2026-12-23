import { expect, test, type Page } from '@playwright/test';
// What the build wrote: the specs run in Node, which does not load the app's content modules.
// A review is a quote with no tokens, so its text is shown as written.
import content from '../../src/content/content.generated.json' with { type: 'json' };

const reviews = content.opinie.opinie.map(({ tresc }) => ({ text: tresc }));

const last = reviews.length - 1;
const section = (page: Page) => page.locator('#opinie');
const slides = (page: Page) => section(page).locator('figure');
// Found by role, so reviews hidden from screen readers do not count.
const exposed = (page: Page) => section(page).getByRole('figure');
const button = (page: Page, name: 'Poprzednia opinia' | 'Następna opinia') => section(page).getByRole('button', { name });

/** The carousel has started once the reviews after the first are hidden from screen readers. */
const started = async (page: Page) => {
  await expect(slides(page)).toHaveCount(reviews.length);
  await expect(exposed(page)).toHaveCount(1);
};
const open = async (page: Page) => {
  await page.goto('/');
  await started(page);
  await section(page).scrollIntoViewIfNeeded();
};
/** Review `index` is the only exposed one, lies in its place and is the only one that can be seen. */
const showsOnly = async (page: Page, index: number) => {
  await expect(exposed(page)).toHaveCount(1);
  await expect(exposed(page).locator('blockquote')).toHaveText(reviews[index]?.text ?? '');
  await expect.poll(() => visible(page)).toEqual([index]);
};
/** Which reviews have any opacity and lie inside the window, whole. */
const visible = (page: Page) =>
  slides(page).evaluateAll((all) =>
    all.flatMap((slide, index) => {
      const box = slide.getBoundingClientRect();
      return Number(getComputedStyle(slide).opacity) > 0 && box.left >= 0 && box.right <= innerWidth ? [index] : [];
    }),
  );

test('the buttons change the review and wrap around, nothing moves on its own, one review is exposed', async ({ page }) => {
  await page.clock.install();
  await open(page);
  await showsOnly(page, 0);
  await page.clock.fastForward('02:00');
  await showsOnly(page, 0);
  await button(page, 'Poprzednia opinia').click();
  await showsOnly(page, last);
  await button(page, 'Następna opinia').click();
  await showsOnly(page, 0);
  await button(page, 'Następna opinia').click();
  await showsOnly(page, 1);
  await expect(section(page).locator('[aria-live="polite"]').getByRole('figure')).toHaveCount(1);
});

/** Drags one finger over the reviews by a share of their width. Beyond half of it, speed does not matter. */
const swipe = async (page: Page, share: number) => {
  const list = section(page).locator('[aria-live]');
  const box = await list.boundingBox();
  if (!box) throw new Error('The list of reviews has no box.');
  const send = (type: string, progress: number) => {
    const touch = { identifier: 1, clientX: box.x + box.width * (0.5 + share * (progress - 0.5)), clientY: box.y + box.height / 2 };
    const touches = type === 'touchend' ? [] : [touch];
    return exposed(page).dispatchEvent(type, { touches, targetTouches: touches, changedTouches: [touch] });
  };
  await send('touchstart', 0);
  for (let step = 1; step <= 10; step++) await send('touchmove', step / 10);
  await send('touchend', 1);
};

test('a touch swipe changes the review in both directions, a mouse drag does not', async ({ page }) => {
  await open(page);
  await swipe(page, -0.6);
  await showsOnly(page, 1);
  await swipe(page, 0.6);
  await showsOnly(page, 0);
  await swipe(page, 0.6);
  await showsOnly(page, last);

  const box = await section(page).locator('[aria-live]').boundingBox();
  if (!box) throw new Error('The list of reviews has no box.');
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.8, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.2, y, { steps: 10 });
  await page.mouse.up();
  // The review after a drag that counted would be exposed at once, on release.
  await showsOnly(page, last);
});

/** Every review can be seen, in one column, none over another. */
const expectAllListed = async (page: Page) => {
  const boxes = await slides(page).evaluateAll((all) =>
    all.map((slide) => {
      const { left, right, top, bottom } = slide.getBoundingClientRect();
      const { opacity, visibility } = getComputedStyle(slide);
      return { seen: Number(opacity) === 1 && visibility === 'visible' && left >= 0 && right <= innerWidth, top, bottom };
    }),
  );
  expect(boxes).toHaveLength(reviews.length);
  boxes.forEach((box, index) => {
    expect(box.seen, `review ${index + 1}`).toBe(true);
    expect(box.bottom, `review ${index + 1}`).toBeGreaterThan(box.top);
    expect(box.top, `review ${index + 1}`).toBeGreaterThanOrEqual(boxes[index - 1]?.bottom ?? 0);
  });
};

test('in print all 15 reviews are listed, whichever one is chosen', async ({ page }) => {
  await open(page);
  await button(page, 'Następna opinia').click();
  await showsOnly(page, 1);
  await page.emulateMedia({ media: 'print' });
  await expectAllListed(page);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('all 15 reviews are listed and exposed, and the buttons are hidden', async ({ page }) => {
    await page.goto('/');
    await expectAllListed(page);
    await expect(exposed(page)).toHaveCount(reviews.length);
    await expect(section(page).locator('button')).toHaveCount(2);
    await expect(section(page).getByRole('button')).toHaveCount(0);
  });
});

test('the page keeps its height when scripts start, and /#kontakt lands on the contact section', async ({ page }) => {
  // How far the section's top edge is from the place where links should stop.
  const miss = () =>
    page.evaluate(() => {
      const top = document.querySelector('#kontakt')?.getBoundingClientRect().top ?? NaN;
      return Math.abs(top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop));
    });
  let letScriptsGo = () => {};
  const gate = new Promise<void>((done) => (letScriptsGo = done));
  await page.route(
    (url) => url.pathname.endsWith('.js'),
    async (route) => {
      await gate;
      await route.continue();
    },
  );
  // Fonts first: when they arrive during the smooth scroll, the landing is a line off, on the old page too.
  await page.goto('/', { waitUntil: 'commit' });
  await page.locator('footer').waitFor();
  await page.waitForFunction(() => [...document.fonts].length > 0 && [...document.fonts].every((font) => font.status === 'loaded'));
  await expect(exposed(page)).toHaveCount(reviews.length);
  const pageHeight = () => page.evaluate(() => document.documentElement.scrollHeight);
  const before = await pageHeight();

  // Scripts start while the page is on its way to the section.
  await page.evaluate(() => { location.hash = '#kontakt'; });
  letScriptsGo();
  await started(page);
  expect(await pageHeight()).toBe(before);
  await expect.poll(miss).toBeLessThanOrEqual(2);

  // The address opened directly, with everything loading at once. 45 px leaves room for that one line.
  await page.unrouteAll({ behavior: 'wait' });
  await page.goto('about:blank');
  await page.goto('/#kontakt');
  await started(page);
  await expect.poll(miss).toBeLessThanOrEqual(45);
});

test('with reduced motion a review changes at once, by button and by swipe', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  // Opacities other than 0 and 1 in the 20 frames after a change would be a fade.
  const fadesAfter = async (change: () => Promise<void>) => {
    await section(page).evaluate((element) => {
      const seen = new Set<string>();
      Object.assign(window, { seenOpacities: seen });
      const list = element.querySelector('[aria-live]');
      new MutationObserver(() => {
        element.querySelectorAll('figure').forEach((slide) => seen.add(getComputedStyle(slide).opacity));
      }).observe(list ?? element, { subtree: true, attributeFilter: ['style'] });
    });
    await change();
    return page.evaluate(async () => {
      const seen = (window as unknown as { seenOpacities: Set<string> }).seenOpacities;
      for (let frame = 0; frame < 20; frame++) await new Promise((done) => requestAnimationFrame(done));
      return [...seen].filter((opacity) => opacity !== '0' && opacity !== '1');
    });
  };
  expect(await fadesAfter(() => button(page, 'Następna opinia').click())).toEqual([]);
  await showsOnly(page, 1);
  // While the finger is down the reviews follow it, so only the time after the release counts.
  await swipe(page, -0.6);
  expect(await fadesAfter(async () => {})).toEqual([]);
  await showsOnly(page, 2);
});

test('the review buttons work from the keyboard and keep their focus', async ({ page }) => {
  await open(page);
  const next = button(page, 'Następna opinia');
  await next.focus();
  await page.keyboard.press('Enter');
  await showsOnly(page, 1);
  await expect(next).toBeFocused();
  await page.keyboard.press('Space');
  await showsOnly(page, 2);
  await button(page, 'Poprzednia opinia').focus();
  await page.keyboard.press('Enter');
  await showsOnly(page, 1);
});
