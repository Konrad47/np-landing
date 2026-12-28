// Checks a live address: node scripts/verify-live.mjs <address>
// The state with a domain (canonical links, indexing, sitemap) is expected only when SITE_URL is set,
// to the same plain https address the build used. Without it every page must be noindex.
// Exit code 0 when every check passes, 1 with the first failed check named.

// The pages that always exist.
const pages = [
  { path: '/', indexed: true },
  { path: '/prywatnosc', indexed: false },
];

function fail(message) {
  throw new Error(message);
}
function check(condition, message) {
  if (!condition) fail(message);
}

function expectedSite(value) {
  if (!value) return '';
  let url;
  try {
    url = new URL(value);
  } catch {
    return fail('SITE_URL is not an address: ' + value);
  }
  check(
    url.protocol === 'https:' && !url.username && !url.password && url.pathname === '/' && !url.search && !url.hash,
    'SITE_URL must be a plain https address: ' + value,
  );
  return url.origin;
}

async function run(address, siteUrl) {
  let origin;
  try {
    origin = new URL(address).origin;
  } catch {
    return fail('Give the address to check, for example: npm run verify -- https://example.pl');
  }
  const site = expectedSite(siteUrl);
  const onWorkersDev = new URL(origin).hostname.endsWith('.workers.dev');

  async function request(path) {
    try {
      return await fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
    } catch (error) {
      return fail(`${path}: no answer (${error instanceof Error ? error.message : error})`);
    }
  }
  async function get(path, status = 200) {
    const response = await request(path);
    check(response.status === status, `${path}: expected status ${status}, got ${response.status}`);
    console.log(status, path);
    return response;
  }

  const header = (response, name) => response.headers.get(name) ?? '';
  const tags = (html, tag) => html.match(new RegExp(`<${tag}\\b[^>]*>`, 'g')) ?? [];
  const attribute = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  const robotsMeta = (html) =>
    tags(html, 'meta')
      .filter((tag) => attribute(tag, 'name') === 'robots')
      .map((tag) => attribute(tag, 'content') ?? '')
      .join(', ');
  const canonical = (html) =>
    tags(html, 'link')
      .filter((tag) => attribute(tag, 'rel') === 'canonical')
      .map((tag) => attribute(tag, 'href'));

  const pageHeaders = [
    ['x-content-type-options', /^nosniff$/i],
    ['referrer-policy', /^same-origin$/i],
    ['permissions-policy', /camera=\(\)/],
    ['strict-transport-security', /max-age=31536000/],
    ['content-security-policy', /default-src 'self'/],
  ];
  function securityHeaders(response, path) {
    for (const [name, pattern] of pageHeaders) {
      check(pattern.test(header(response, name)), `${path}: header ${name} is missing or wrong: "${header(response, name)}"`);
    }
    check(/frame-ancestors 'none'/.test(header(response, 'content-security-policy')), `${path}: the CSP lacks frame-ancestors 'none'`);
  }

  function checkPage(page, response, html) {
    securityHeaders(response, page.path);
    check(/max-age=0, must-revalidate/.test(header(response, 'cache-control')), `${page.path}: cache-control is "${header(response, 'cache-control')}"`);
    const noindexInHtml = /noindex/i.test(robotsMeta(html));
    const noindexInHeader = /noindex/i.test(header(response, 'x-robots-tag'));
    const canonicals = canonical(html);
    if (site && page.indexed) {
      check(!noindexInHtml && !noindexInHeader, `${page.path}: is marked noindex although SITE_URL is set`);
      check(canonicals.length === 1 && canonicals[0] === site + page.path, `${page.path}: canonical link should be ${site + page.path}, found ${canonicals.join(', ') || 'none'}`);
    } else {
      check(noindexInHtml, `${page.path}: the page has no noindex meta tag`);
      check(canonicals.length === 0, `${page.path}: has a canonical link, found ${canonicals.join(', ')}`);
      if (!site) check(noindexInHeader, `${page.path}: the X-Robots-Tag header lacks noindex`);
    }
  }

  const htmlOf = {};
  for (const page of pages) {
    const response = await get(page.path);
    const html = await response.text();
    htmlOf[page.path] = html;
    checkPage(page, response, html);
  }

  // The patient page exists only while it is switched on: then the home page links it and it is an indexed page.
  // Unlinked, /dla-pacjenta answers 404.
  const patientShown = (htmlOf['/'] ?? '').includes('href="/dla-pacjenta"');
  const patient = await get('/dla-pacjenta', patientShown ? 200 : 404);
  if (patientShown) {
    const html = await patient.text();
    htmlOf['/dla-pacjenta'] = html;
    checkPage({ path: '/dla-pacjenta', indexed: true }, patient, html);
  } else {
    await patient.body?.cancel();
    console.log('/: no link to /dla-pacjenta, the page is switched off and its PDF checks are skipped');
  }

  // The articles exist only while one is published: then /artykuly and each article are indexed pages.
  // Without one /artykuly answers 404 and nothing links to it. The article checked is the list's first card.
  const articlePaths = [];
  const list = await request('/artykuly');
  const homeLinksArticles = (htmlOf['/'] ?? '').includes('href="/artykuly"');
  if (list.status === 404) {
    await list.body?.cancel();
    console.log('404 /artykuly: no article is published, the article checks are skipped');
    check(!homeLinksArticles, '/: links to /artykuly, which answers 404');
  } else {
    check(list.status === 200, `/artykuly: expected status 200 or 404, got ${list.status}`);
    console.log(200, '/artykuly');
    const listHtml = await list.text();
    checkPage({ path: '/artykuly', indexed: true }, list, listHtml);
    check(homeLinksArticles, '/: does not link to /artykuly');
    const path = listHtml.match(/href="(\/artykuly\/[^"/?#]+)"/)?.[1];
    check(path, '/artykuly: no card links to an article');
    const response = await get(path);
    const html = await response.text();
    checkPage({ path, indexed: true }, response, html);
    articlePaths.push('/artykuly', path);
    const unknown = await get('/artykuly/nie-ma-takiego-artykulu', 404);
    await unknown.body?.cancel();
    // The covers are the site's own files: the CSP allows pictures from the site only.
    const pictures = [...html.matchAll(/<img\b[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]);
    const cover = pictures.find((src) => src.startsWith('/img/artykuly/'));
    check(cover, `${path}: no cover under /img/artykuly/`);
    for (const src of pictures) check(src.startsWith('/') && !src.startsWith('//'), `${path}: the picture ${src} is not on the site's own address`);
    const picture = await get(cover);
    check(/^image\//.test(header(picture, 'content-type')), `${cover}: content-type is "${header(picture, 'content-type')}", expected a picture`);
    check(/max-age=31536000/.test(header(picture, 'cache-control')) && /immutable/.test(header(picture, 'cache-control')), `${cover}: cache-control is "${header(picture, 'cache-control')}", expected one year and immutable`);
    await picture.body?.cancel();
  }

  // The terms page exists only while it is switched on: then it is a noindex page, never in the sitemap.
  // Switched off, /regulamin answers 404 and no page links to it.
  const terms = await request('/regulamin');
  if (terms.status === 404) {
    await terms.body?.cancel();
    console.log('404 /regulamin: the terms page is switched off');
    for (const [path, html] of Object.entries(htmlOf)) check(!html.includes('href="/regulamin"'), `${path}: links to /regulamin, which answers 404`);
  } else {
    check(terms.status === 200, `/regulamin: expected status 200 or 404, got ${terms.status}`);
    console.log(200, '/regulamin');
    checkPage({ path: '/regulamin', indexed: false }, terms, await terms.text());
  }

  const missing = await get('/takiej-strony-nie-ma', 404);
  securityHeaders(missing, '/takiej-strony-nie-ma');
  await missing.body?.cancel();

  const home = htmlOf['/'] ?? '';
  const asset = home.match(/(?:src|href)="(\/_next\/static\/[^"]+)"/)?.[1];
  check(asset, '/: no file under /_next/static/ is linked');
  const hashed = await get(asset);
  check(/max-age=31536000/.test(header(hashed, 'cache-control')) && /immutable/.test(header(hashed, 'cache-control')), `${asset}: cache-control is "${header(hashed, 'cache-control')}", expected one year and immutable`);
  check(/nosniff/i.test(header(hashed, 'x-content-type-options')), `${asset}: header x-content-type-options is missing`);
  await hashed.body?.cancel();

  if (patientShown) {
    const files = [...new Set([...(htmlOf['/dla-pacjenta'] ?? '').matchAll(/href="(\/materialy\/[\w-]+\.pdf)"/g)].map((m) => m[1]))];
    // The number of questionnaires is edited in Sanity; the scoring cards are always there.
    check(!files.includes('/materialy/kwestionariusze.pdf'), '/dla-pacjenta: /materialy/kwestionariusze.pdf must not be linked');
    check(files.includes('/materialy/punktacja.pdf'), '/dla-pacjenta: /materialy/punktacja.pdf is not linked');
    check(files.length >= 2, `/dla-pacjenta: expected at least 2 PDF files, found ${files.length}`);
    for (const file of files) {
      const pdf = await get(file);
      check(/^application\/pdf/.test(header(pdf, 'content-type')), `${file}: content-type is "${header(pdf, 'content-type')}", expected application/pdf`);
      check(/nosniff/i.test(header(pdf, 'x-content-type-options')), `${file}: header x-content-type-options is missing`);
      const bytes = new Uint8Array(await pdf.arrayBuffer());
      check(new TextDecoder().decode(bytes.slice(0, 5)) === '%PDF-', `${file}: the file is not a PDF`);
      if (onWorkersDev) check(/noindex/i.test(header(pdf, 'x-robots-tag')), `${file}: the workers.dev address lacks the X-Robots-Tag noindex header`);
    }
  }

  const icon = await get('/favicon.ico');
  check(/icon/.test(header(icon, 'content-type')), `/favicon.ico: content-type is "${header(icon, 'content-type')}"`);
  await icon.body?.cancel();

  const robots = await (await get('/robots.txt')).text();
  check(/^allow:\s*\/\s*$/im.test(robots), '/robots.txt: crawling is not allowed');
  if (site) {
    check(robots.includes(`Sitemap: ${site}/sitemap.xml`), `/robots.txt: lacks "Sitemap: ${site}/sitemap.xml"`);
    const sitemap = await (await get('/sitemap.xml')).text();
    check(sitemap.includes(`<loc>${site}/</loc>`), '/sitemap.xml: lacks the home page');
    const listsPatient = sitemap.includes(`<loc>${site}/dla-pacjenta</loc>`);
    check(listsPatient === patientShown, `/sitemap.xml: ${patientShown ? 'lacks' : 'lists'} /dla-pacjenta`);
    check(!sitemap.includes('/prywatnosc'), '/sitemap.xml: lists /prywatnosc');
    check(!sitemap.includes('/regulamin'), '/sitemap.xml: lists /regulamin');
    for (const path of articlePaths) check(sitemap.includes(`<loc>${site}${path}</loc>`), `/sitemap.xml: lacks ${path}`);
  } else {
    check(!/sitemap:/i.test(robots), '/robots.txt: names a sitemap although SITE_URL is not set');
    await get('/sitemap.xml', 404);
  }

  check(/href="mailto:[^"]+@[^"]+"/.test(home), '/: no plain mailto: address (is Email Address Obfuscation on?)');
  check(!/email-protection/.test(home), '/: the email address is replaced by Cloudflare (Email Address Obfuscation is on)');
  check(!home.includes('cloudflareinsights.com'), '/: a script from cloudflareinsights.com is added (Web Analytics automatic setup is on)');
  check(!home.includes('/cdn-cgi/'), '/: a script or link under /cdn-cgi/ is added by Cloudflare');

  console.log(onWorkersDev ? 'All checks passed (workers.dev address).' : 'All checks passed.');
}

try {
  await run(process.argv[2] ?? '', process.env.SITE_URL);
} catch (error) {
  console.error('FAILED: ' + (error instanceof Error ? error.message : error));
  process.exitCode = 1;
}
