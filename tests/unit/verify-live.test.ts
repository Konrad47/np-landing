import { execFile } from 'node:child_process';
import { createServer, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { contact } from '@/content/contact';

const domain = 'https://example.pl';
// A fixed list: the check must not depend on which questionnaires the content holds today.
const pdfs = ['gad-7.pdf', 'punktacja.pdf'];

type Fault = 'none' | 'no-hsts' | 'wrong-status' | 'foreign-script' | 'indexed-without-domain' | 'lost-article' | 'foreign-cover';
// The article the fake list links first.
const article = '/artykuly/pierwszy-tekst';
const cover = '/img/artykuly/pierwszy-tekst-0a1b2c3d-1600.webp';

const pageHeaders: Record<string, string> = {
  'cache-control': 'public, max-age=0, must-revalidate',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'same-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'strict-transport-security': 'max-age=31536000',
  'content-security-policy': "default-src 'self'; frame-ancestors 'none'",
};

/** A small server that answers like the finished site, with or without a domain and articles, and one fault on demand. */
function fakeSite(withDomain: boolean, fault: Fault, files: string[], articles: boolean): Promise<Server> {
  const noindex = !withDomain;
  function page(res: ServerResponse, path: string, status: number, body: string) {
    const headers = { ...pageHeaders, 'content-type': 'text/html' };
    if (fault === 'no-hsts') delete (headers as Record<string, string>)['strict-transport-security'];
    if (noindex && fault !== 'indexed-without-domain') (headers as Record<string, string>)['x-robots-tag'] = 'noindex, nofollow';
    res.writeHead(status, headers).end(body);
  }
  function html(path: string, indexed: boolean) {
    const robots = !indexed || (noindex && fault !== 'indexed-without-domain') ? '<meta name="robots" content="noindex, nofollow"/>' : '';
    const canonical = withDomain && indexed ? `<link rel="canonical" href="${domain}${path}"/>` : '';
    const extra = fault === 'foreign-script' ? '<script src="https://static.cloudflareinsights.com/beacon.min.js"></script>' : '';
    const pdfLinks = files.map((f) => `<a href="/materialy/${f}">${f}</a>`).join('');
    const articleLinks = articles ? '<a href="/artykuly">Artykuły</a>' : '';
    return `<html><head>${robots}${canonical}<script src="/_next/static/chunks/app-abc123.js"></script>${extra}</head><body><a href="${contact.email.href}">mail</a>${articleLinks}${pdfLinks}</body></html>`;
  }
  const articlePaths = articles ? ['/artykuly', article] : [];
  const server = createServer((req, res) => {
    const path = req.url ?? '/';
    if (path === '/') return page(res, path, fault === 'wrong-status' ? 500 : 200, html(path, true));
    if (path === '/dla-pacjenta') return page(res, path, 200, html(path, true));
    if (path === '/prywatnosc') return page(res, path, 200, html(path, false));
    if (articles && path === '/artykuly') {
      const first = fault === 'lost-article' ? '/artykuly/zgubiony' : article;
      return page(res, path, 200, html(path, true).replace('</body>', `<a href="${first}">Czytaj</a><a href="/artykuly/drugi">Czytaj</a></body>`));
    }
    if (articles && path === article) {
      const src = fault === 'foreign-cover' ? 'https://cdn.sanity.io/images/x/y/okladka.png' : cover;
      return page(res, path, 200, html(path, true).replace('</body>', `<img src="/img/symbol.svg" alt=""/><img src="${src}" alt="Okładka"/></body>`));
    }
    if (articles && path === cover) {
      return void res.writeHead(200, { 'content-type': 'image/webp', 'cache-control': 'public, max-age=31536000, immutable' }).end('w');
    }
    if (path.startsWith('/_next/static/')) {
      return void res.writeHead(200, { 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', 'content-type': 'text/javascript' }).end('1');
    }
    if (path.startsWith('/materialy/')) {
      return void res.writeHead(200, { 'content-type': 'application/pdf', 'x-content-type-options': 'nosniff' }).end('%PDF-1.4 test');
    }
    if (path === '/favicon.ico') return void res.writeHead(200, { 'content-type': 'image/x-icon' }).end('i');
    if (path === '/robots.txt') {
      return void res.writeHead(200, { 'content-type': 'text/plain' }).end(`User-Agent: *\nAllow: /\n${withDomain ? `\nSitemap: ${domain}/sitemap.xml\n` : ''}`);
    }
    if (path === '/sitemap.xml' && withDomain) {
      const urls = ['/', '/dla-pacjenta', ...articlePaths].map((p) => `<url><loc>${domain}${p}</loc></url>`).join('');
      return void res.writeHead(200, { 'content-type': 'application/xml' }).end(`<urlset>${urls}</urlset>`);
    }
    page(res, path, 404, '<html><head><meta name="robots" content="noindex"/></head></html>');
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function verify(server: Server, siteUrl: string): Promise<{ code: number; out: string; err: string }> {
  const { port } = server.address() as AddressInfo;
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      ['scripts/verify-live.mjs', `http://127.0.0.1:${port}`],
      { env: { ...process.env, SITE_URL: siteUrl } },
      (error, out, err) => resolve({ code: error ? ((error as { code?: number }).code ?? 1) : 0, out, err }),
    );
  });
}

const servers: Server[] = [];
async function start(withDomain: boolean, fault: Fault = 'none', files = pdfs, articles = false) {
  const server = await fakeSite(withDomain, fault, files, articles);
  servers.push(server);
  return server;
}
afterEach(async () => {
  await Promise.all(servers.splice(0).map((s) => new Promise((done) => s.close(done))));
});

describe('scripts/verify-live.mjs', () => {
  it('passes against a site without a domain and against one with a domain', async () => {
    const without = await verify(await start(false), '');
    expect(without.err).toBe('');
    expect(without.code).toBe(0);
    const withD = await verify(await start(true), domain);
    expect(withD.err).toBe('');
    expect(withD.code).toBe(0);
    expect(withD.out).toContain('All checks passed');
  });

  it('fails naming the cause: a missing header, a wrong status, a foreign script, wrong indexing', async () => {
    const missing = await verify(await start(false, 'no-hsts'), '');
    expect(missing.code).toBe(1);
    expect(missing.err).toMatch(/strict-transport-security is missing/);
    const status = await verify(await start(false, 'wrong-status'), '');
    expect(status.code).toBe(1);
    expect(status.err).toMatch(/\/: expected status 200, got 500/);
    const script = await verify(await start(false, 'foreign-script'), '');
    expect(script.code).toBe(1);
    expect(script.err).toMatch(/cloudflareinsights\.com/);
    const indexed = await verify(await start(false, 'indexed-without-domain'), '');
    expect(indexed.code).toBe(1);
    expect(indexed.err).toMatch(/no noindex meta tag/);
    // A site without a domain checked as if it had one: the canonical link is missing.
    const wrongState = await verify(await start(false), domain);
    expect(wrongState.code).toBe(1);
  });

  it('fails when the PDF links are not the scoring cards with at least one questionnaire', async () => {
    const cases: [string[], RegExp][] = [
      [[...pdfs, 'kwestionariusze.pdf'], /kwestionariusze\.pdf must not be linked/],
      [['gad-7.pdf', 'phq-9.pdf'], /punktacja\.pdf is not linked/],
      [['punktacja.pdf'], /expected at least 2 PDF files, found 1/],
    ];
    for (const [files, message] of cases) {
      const result = await verify(await start(false, 'none', files), '');
      expect(result.code).toBe(1);
      expect(result.err).toMatch(message);
    }
  });
  it('checks /artykuly and the article of its first card, and skips both while /artykuly answers 404', async () => {
    for (const withDomain of [false, true]) {
      const result = await verify(await start(withDomain, 'none', pdfs, true), withDomain ? domain : '');
      expect(result.err).toBe('');
      expect(result.code).toBe(0);
      expect(result.out).toContain('200 /artykuly\n');
      expect(result.out).toContain(`200 ${article}\n`);
      expect(result.out).toContain(`200 ${cover}\n`);
      expect(result.out).toContain('404 /artykuly/nie-ma-takiego-artykulu\n');
    }
    const skipped = await verify(await start(false), '');
    expect(skipped.code).toBe(0);
    expect(skipped.out).toContain('/artykuly: no article is published, the article checks are skipped');
    expect(skipped.out).not.toContain(`200 ${article}`);
  });

  it('fails when the first card leads to a missing article or the cover comes from another address', async () => {
    const lost = await verify(await start(false, 'lost-article', pdfs, true), '');
    expect(lost.code).toBe(1);
    expect(lost.err).toMatch(/\/artykuly\/zgubiony: expected status 200, got 404/);
    const foreign = await verify(await start(false, 'foreign-cover', pdfs, true), '');
    expect(foreign.code).toBe(1);
    expect(foreign.err).toMatch(/no cover under \/img\/artykuly\//);
  });
});
