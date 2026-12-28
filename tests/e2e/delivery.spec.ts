import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type APIResponse, type Page } from '@playwright/test';
// What the build wrote: the specs run in Node, which does not load the app's content modules.
import generated from '../../src/content/content.generated.json' with { type: 'json' };
import type { Content } from '../../src/content/shared';

// Typed through the content model: with no article published, the JSON's own type would be `never[]`
// and `next build`, which type-checks the specs too, would fail.
const content = generated as unknown as Pick<Content, 'articles' | 'articleTopics'>;

const root = join(import.meta.dirname, '..', '..');
const article = `/artykuly/${content.articles[0]!.adres}`;
const pagePaths = ['/', '/dla-pacjenta', '/prywatnosc', '/artykuly', article];
const pageHeaders = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'same-origin',
  'strict-transport-security': 'max-age=31536000',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};
// The practical CSP of the spec, without the form: the same directives, in any order.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
];
const mustRevalidate = 'public, max-age=0, must-revalidate';
const immutable = 'public, max-age=31536000, immutable';

const directives = (response: APIResponse) =>
  (response.headers()['content-security-policy'] ?? '').split(';').map((part) => part.trim()).filter(Boolean).sort();

test('the pages answer 200, old .html addresses and unknown ones 404 without a redirect, sitemap 404, robots.txt lets crawlers in', async ({ request }) => {
  for (const path of pagePaths) expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(200);
  for (const path of ['/index.html', '/dla-pacjenta.html', '/prywatnosc.html', '/panel.html', '/nie-ma-takiej-strony', '/dla-pacjenta/x', '/artykuly/nie-ma', '/regulamin']) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(404);
    expect(response.headers().location, path).toBeUndefined();
  }
  expect((await request.get('/sitemap.xml', { maxRedirects: 0 })).status()).toBe(404);
  const robots = await request.get('/robots.txt', { maxRedirects: 0 });
  expect(robots.status()).toBe(200);
  const lines = (await robots.text()).split(/\r?\n/).map((line) => line.trim().toLowerCase());
  expect(lines).toContain('user-agent: *');
  expect(lines).toContain('allow: /');
  expect(lines.filter((line) => line.startsWith('disallow:') && line !== 'disallow:')).toEqual([]);
  expect(lines.filter((line) => line.startsWith('sitemap:'))).toEqual([]);
});

test('every kind of response carries the headers and caching of the spec, and noindex is in the HTML and the headers', async ({ request }) => {
  const home = await request.get('/');
  const html = await home.text();
  const patientHtml = await (await request.get('/dla-pacjenta')).text();
  const articleHtml = await (await request.get(article)).text();

  for (const path of [...pagePaths, '/robots.txt', '/nie-ma-takiej-strony']) {
    const response = await request.get(path);
    expect(response.headers(), path).toMatchObject(pageHeaders);
    expect(directives(response), path).toEqual([...csp].sort());
    // Next's own `no-store` stays on the 404 page.
    if (path === '/nie-ma-takiej-strony') expect(response.headers()['cache-control']).toContain('no-store');
    else expect(response.headers()['cache-control'], path).toBe(mustRevalidate);
    if (path !== '/robots.txt') expect(response.headers()['x-robots-tag'], path).toBe('noindex, nofollow');
  }
  for (const path of [...pagePaths, '/nie-ma-takiej-strony']) {
    const page = await (await request.get(path)).text();
    const tags = [...page.matchAll(/<meta\b[^>]*\bname="robots"[^>]*>/g)].map((match) => match[0]);
    expect(tags.length, path).toBeGreaterThan(0);
    for (const tag of tags) expect(tag, path).toMatch(/content="[^"]*noindex/);
    expect(page, path).not.toMatch(/rel="canonical"|property="og:url"/);
  }

  const asset = /\/_next\/static\/[^"'\s)]+\.(?:js|css)/.exec(html)?.[0];
  const photo = /\/img\/foto\/[\w.-]+\.webp/.exec(html)?.[0];
  const cover = /\/img\/artykuly\/[\w.-]+\.webp/.exec(articleHtml)?.[0];
  const pdf = '/materialy/punktacja.pdf';
  expect(patientHtml, 'the patient page links the scoring cards').toContain(`href="${pdf}"`);
  expect(patientHtml).not.toContain('kwestionariusze.pdf');
  expect([asset, photo, cover], 'the pages link a hashed file, a photo and a cover').not.toContain(undefined);
  for (const path of [asset!, photo!, cover!]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()['cache-control'], path).toBe(immutable);
    expect(response.headers()['x-content-type-options'], path).toBe('nosniff');
  }
  for (const path of [pdf, '/udostepnianie.jpg']) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()['cache-control'], path).toBe(mustRevalidate);
    expect(response.headers()['x-content-type-options'], path).toBe('nosniff');
  }
  expect((await (await request.get(pdf)).body()).subarray(0, 5).toString()).toBe('%PDF-');
  // The portrait is far below the 317 KB of the old file.
  const portrait = /\/img\/foto\/natalia-pisarek-[\w-]+\.webp/.exec(html)?.[0];
  expect(portrait).toBeTruthy();
  expect((await (await request.get(portrait!)).body()).length).toBeLessThan(40_000);
});

test('with the form off there is no form, no Turnstile address anywhere and no marker of the test sender', async ({ request }, info) => {
  const turnstile = /turnstile|challenges\.cloudflare\.com/i;
  for (const path of pagePaths) {
    const response = await request.get(path);
    const html = await response.text();
    expect(html, path).not.toMatch(/<form[\s>]/);
    expect(html, path).not.toMatch(turnstile);
    expect((response.headers()['content-security-policy'] ?? ''), path).not.toMatch(turnstile);
    for (const src of new Set([...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((match) => match[1]))) {
      const script = await request.get(src!);
      expect(script.status(), src).toBe(200);
      expect(await script.text(), src).not.toMatch(turnstile);
    }
  }
  // The files are the same for every project: one scan is enough.
  if (info.project.name !== 'desktop') return;
  const folder = join(root, '.open-next');
  const files = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
  const found = files.filter((file) => readFileSync(join(file.parentPath, file.name)).includes('stand-in-sender-must-fail'));
  expect(found.map((file) => join(file.parentPath, file.name))).toEqual([]);
});

test('the browser\'s JavaScript holds neither @portabletext/react nor the content from Sanity', async ({ request }, info) => {
  // A warning text of @portabletext/react, and field names that exist only in the content JSON.
  const markers = ['specify a component for it', '@portabletext', 'kartyPunktacji', 'liczbaSpotkan', 'ustawieniaSeo'];
  const scripts = new Set<string>();
  for (const path of [...pagePaths, '/nie-ma-takiej-strony']) {
    const html = await (await request.get(path)).text();
    for (const match of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)) scripts.add(match[1]!);
  }
  expect(scripts.size, 'the pages load scripts').toBeGreaterThan(0);
  for (const src of scripts) {
    const script = await request.get(src);
    expect(script.status(), src).toBe(200);
    const text = await script.text();
    expect(markers.filter((marker) => text.includes(marker)), src).toEqual([]);
  }
  // The markers do survive the build: the server's code holds each of them.
  if (info.project.name !== 'desktop') return;
  const folder = join(root, '.open-next', 'server-functions');
  const server = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.js'))
    .map((entry) => readFileSync(join(entry.parentPath, entry.name), 'utf8'));
  expect(markers.filter((marker) => !server.some((text) => text.includes(marker)))).toEqual([]);
});

/** Scrolls from the top to the bottom in steps, each one settled before the next. */
async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    const frame = () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));
    const height = () => document.documentElement.scrollHeight;
    for (let y = 0; y < height(); y += Math.max(200, innerHeight / 2)) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await frame();
    }
    window.scrollTo({ top: height(), behavior: 'instant' });
    await frame();
  });
}

test('no CSP violation, console error or failed file while scrolling through each page', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener('securitypolicyviolation', (event) =>
      (window as unknown as { __csp: string[] }).__csp.push(`${event.violatedDirective} ${event.blockedURI}`),
    );
  });
  const problems: string[] = [];
  page.on('console', (message) => {
    // The browser reports the 404 of the 404 page itself as a console error; the page is not a file it loads.
    if (message.location().url.endsWith('/nie-ma-takiej-strony')) return;
    if (message.type() === 'error' || /content security policy|hydrat/i.test(message.text())) problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('requestfailed', (request) => problems.push(`failed: ${request.url()}`));
  page.on('response', (response) => {
    if (response.status() >= 400 && response.request().resourceType() !== 'document') problems.push(`${response.status()} ${response.url()}`);
  });

  for (const path of [...pagePaths, '/nie-ma-takiej-strony']) {
    await page.goto(path);
    await page.locator('main').waitFor();
    if (path === '/') await page.locator('#opinie figure[aria-hidden]').first().waitFor({ state: 'attached' });
    await scrollThrough(page);
    // Every cover on the page has loaded, so a blocked picture would have shown as a violation.
    if (path.startsWith('/artykuly')) {
      const covers = page.locator('main img[src^="/img/artykuly/"]');
      expect(await covers.count(), path).toBeGreaterThan(0);
      await expect.poll(() => covers.evaluateAll((images) => images.every((image) => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0)), path).toBe(true);
    }
    const violations = await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);
    expect(violations, path).toEqual([]);
  }
  expect(problems).toEqual([]);
});
