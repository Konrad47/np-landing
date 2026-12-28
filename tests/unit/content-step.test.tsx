import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

// The whole content path, from a copy of the seed to the page: the real content step run by Node,
// its JSON given to the page in place of the committed seed's, and the page rendered from it.
// The committed seed is never changed: each test edits its own copy in a temporary folder.

const root = fileURLToPath(new URL('../../', import.meta.url));
const src = path.join(root, 'src');
const generatedCovers = path.join(root, 'public', 'img', 'artykuly');
const temporary: string[] = [];

afterEach(() => {
  vi.doUnmock('@/content/content.generated.json');
  vi.resetModules();
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** What a run of the step is given besides the seed: its arguments, its settings and a booking overlay. */
type StepOptions = { argv?: string[]; env?: Record<string, string>; overlay?: string };

/**
 * Runs `scripts/content.ts` on a copy of the seed changed by `edit` (unchanged when `edit` is null),
 * writing into a temporary folder. The copy's PDFs and covers point at the committed ones, so nothing
 * is copied but the seed itself. `overlay`, when given, is written there as the booking overlay file.
 */
function runContentStep(
  edit: ((seed: string) => string) | null,
  { argv = ['--snapshot'], env = {}, overlay }: StepOptions = {},
): { status: number; stderr: string; jsonFile: string; pdfDir: string } {
  const dir = mkdtempSync(path.join(tmpdir(), 'content-step-'));
  temporary.push(dir);
  const pdfs = path.join(root, 'assets', 'content', 'materialy').replaceAll('\\', '/');
  const original = readFileSync(path.join(root, 'assets', 'content', 'seed.ndjson'), 'utf8');
  const changed = edit ? edit(original) : original;
  if (edit) expect(changed, 'the edit changes the copy of the seed').not.toBe(original);
  const covers = path.join(root, 'assets', 'content', 'okladki').replaceAll('\\', '/');
  const seedFile = path.join(dir, 'seed.ndjson');
  writeFileSync(seedFile, changed.replaceAll('file@file://./materialy/', `file@file://${pdfs}/`).replaceAll('image@file://./okladki/', `image@file://${covers}/`));
  const jsonFile = path.join(dir, 'content.generated.json');
  const pdfDir = path.join(dir, 'materialy');
  const script = pathToFileURL(path.join(root, 'scripts', 'content.ts')).href;
  // The covers go to the temporary folder too: the step removes every other file from its cover folder.
  // It starts as a copy of the covers `npm test`'s pretest step made: their names carry the hash of the
  // image and the settings, so the step skips them rather than encode all of them again for each test
  // (about a second, more under load). Writing covers is tested in articles-build and content-source.
  const coverDir = path.join(dir, 'okladki');
  if (existsSync(generatedCovers)) cpSync(generatedCovers, coverDir, { recursive: true });
  const bookingOverlayFile = path.join(dir, 'booking-on.ndjson');
  if (overlay !== undefined) writeFileSync(bookingOverlayFile, overlay);
  const options = JSON.stringify({ argv, env, seedFile, jsonFile, pdfDir, coverDir, bookingOverlayFile });
  const code = `const m = await import(${JSON.stringify(script)}); await m.run(${options});`;
  try {
    execFileSync(process.execPath, ['--input-type=module', '-e', code], { cwd: root, stdio: 'pipe' });
    return { status: 0, stderr: '', jsonFile, pdfDir };
  } catch (error) {
    const failed = error as { status: number; stderr: Buffer };
    return { status: failed.status, stderr: failed.stderr.toString(), jsonFile, pdfDir };
  }
}

// The tests that run the step start a Node process and then import a page cold. Alone the slowest
// takes about 1.3 s, but under the full `npm test` it took 3.6 s (5.1 s before the covers were
// copied), past or near vitest's 5 s default, and CI machines are slower still.
const stepTimeout = 20_000;

describe('the content step on an edited copy of the seed', { timeout: stepTimeout }, () => {
  it('shows a heading changed in the seed on the rendered home page', async () => {
    const step = runContentStep((seed) => seed.replace('"text":"u dorosłych"', '"text":"dla dorosłych i młodzieży"'));
    expect(step.status, step.stderr).toBe(0);

    const generated = JSON.parse(readFileSync(step.jsonFile, 'utf8')) as Record<string, unknown>;
    vi.resetModules();
    vi.doMock('@/content/content.generated.json', () => ({ default: generated }));
    const { default: HomePage } = await import('@/app/page');
    const html = renderToStaticMarkup(<HomePage />);

    expect(html).toMatch(/<h2[^>]*>Diagnoza ADHD <em>dla dorosłych i młodzieży<\/em><\/h2>/);
    // The old heading is gone from the ADHD section (an article title in the teaser may say "u dorosłych").
    const adhd = /<section\b[^>]*\sid="adhd"[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
    expect(adhd).toContain('dla dorosłych i młodzieży');
    expect(adhd).not.toContain('u dorosłych');
  });

  it('fails on a price of "abc", naming the document and the field, and writes nothing', () => {
    const step = runContentStep((seed) => seed.replace('"cena":1000', '"cena":"abc"'));

    expect(step.status).not.toBe(0);
    expect(step.stderr).toContain('document "diagnozaAdhd", field "cena" (Cena pakietu (zł)): must be a number');
    expect(existsSync(step.jsonFile)).toBe(false);
    expect(existsSync(step.pdfDir)).toBe(false);
  });
});

const bookingOverlay = readFileSync(path.join(root, 'tests', 'fixtures', 'booking-on.ndjson'), 'utf8');

type BookingContent = {
  kalendarzRezerwacji: { wlaczony: boolean; linkDoRezerwacji?: string; prywatnosc: unknown[] };
  regulamin: { wlaczony: boolean; tytul: string; tresc: unknown[] };
  daneKontaktowe: { telefon: string; daneFirmy?: { nazwa: string; adres: string; nip: string; regon?: string } };
};

describe('the booking test build', { timeout: stepTimeout }, () => {
  it('merges the overlay into the seed documents by _id, top-level fields only, only with BOOKING_TEST_BUILD=1', () => {
    const on = runContentStep(null, { env: { BOOKING_TEST_BUILD: '1' }, overlay: bookingOverlay });
    expect(on.status, on.stderr).toBe(0);
    const generated = JSON.parse(readFileSync(on.jsonFile, 'utf8')) as BookingContent;
    expect(generated.kalendarzRezerwacji.wlaczony).toBe(true);
    expect(generated.kalendarzRezerwacji.linkDoRezerwacji).toBe('https://cal.com/test-gabinet/konsultacja-online');
    expect(generated.regulamin.wlaczony).toBe(true);
    expect(generated.daneKontaktowe.daneFirmy).toMatchObject({ nip: '000-000-00-00', regon: '000000000' });
    // The fields the overlay does not name come from the seed.
    expect(generated.kalendarzRezerwacji.prywatnosc.length).toBeGreaterThan(0);
    expect(generated.regulamin.tytul).toBe('Regulamin');
    expect(generated.regulamin.tresc.length).toBeGreaterThan(0);
    expect(generated.daneKontaktowe.telefon).toBe('+48 731 003 886');

    // Without the setting, the overlay is not read: the seed keeps everything off.
    const off = runContentStep(null, { env: { BOOKING_TEST_BUILD: '' }, overlay: bookingOverlay });
    expect(off.status, off.stderr).toBe(0);
    const seedOnly = JSON.parse(readFileSync(off.jsonFile, 'utf8')) as BookingContent;
    expect(seedOnly.kalendarzRezerwacji.wlaczony).toBe(false);
    expect(seedOnly.regulamin.wlaczony).toBe(false);
    expect(seedOnly.daneKontaktowe).not.toHaveProperty('daneFirmy');
  });

  it('stops on an overlay document the seed does not have, and writes nothing', () => {
    const step = runContentStep(null, { env: { BOOKING_TEST_BUILD: '1' }, overlay: `${bookingOverlay}{"_id":"kalendarz","_type":"kalendarz","wlaczony":true}\n` });
    expect(step.status).not.toBe(0);
    expect(step.stderr).toContain('booking-on.ndjson: the seed has no document with _id "kalendarz"');
    expect(existsSync(step.jsonFile)).toBe(false);
  });

  it('cannot be used with Sanity', () => {
    const env = { BOOKING_TEST_BUILD: '1', SANITY_PROJECT_ID: 'abc123', SANITY_DATASET: 'production' };
    const step = runContentStep(null, { argv: [], env, overlay: bookingOverlay });
    expect(step.status).not.toBe(0);
    expect(step.stderr).toContain('BOOKING_TEST_BUILD=1 cannot be used with Sanity. Leave SANITY_PROJECT_ID and SANITY_DATASET empty.');
    expect(existsSync(step.jsonFile)).toBe(false);
  });
});

/** The seed with its first article changed by `edit`. */
function editFirstArticle(seed: string, edit: (article: { adres: { current: string }; wstep: string; tresc: unknown[] }) => void): string {
  const lines = seed.split('\n');
  const index = lines.findIndex((line) => line.includes('"_type":"artykul"'));
  const article = JSON.parse(lines[index]!) as Parameters<typeof edit>[0];
  edit(article);
  lines[index] = JSON.stringify(article);
  return lines.join('\n');
}

const tokenItem = (text: string) => ({
  _type: 'block',
  _key: 'token',
  style: 'normal',
  listItem: 'bullet',
  level: 1,
  markDefs: [],
  children: [{ _type: 'span', _key: 's', text, marks: [] }],
});

describe('tokens in an article', { timeout: stepTimeout }, () => {
  it('are filled in the intro and in a list item of the rendered article page', async () => {
    let address = '';
    const step = runContentStep((seed) =>
      editFirstArticle(seed, (article) => {
        address = article.adres.current;
        article.wstep = 'Pracuję od {od roku} roku.';
        article.tresc.push(tokenItem('Sesja trwa {długość sesji}, napisz: {e-mail}'));
      }),
    );
    expect(step.status, step.stderr).toBe(0);

    const generated = JSON.parse(readFileSync(step.jsonFile, 'utf8')) as { daneKontaktowe: { odRoku: number; dlugoscSesji: string; email: string } };
    vi.resetModules();
    vi.doMock('@/content/content.generated.json', () => ({ default: generated }));
    const { default: ArticlePage } = await import('@/app/artykuly/[slug]/page');
    const html = renderToStaticMarkup(await ArticlePage({ params: Promise.resolve({ slug: address }) }));

    const { odRoku, dlugoscSesji, email } = generated.daneKontaktowe;
    expect(html).toContain(`Pracuję od ${odRoku} roku.`);
    expect(html).toContain(`<li>Sesja trwa ${dlugoscSesji}, napisz: <a href="mailto:${email}">${email}</a></li>`);
    expect(html).not.toMatch(/\{(od roku|długość sesji|e-mail)\}/);
  });

  it('fail the build when unknown, naming the article and the field, and nothing is written', () => {
    let address = '';
    const step = runContentStep((seed) =>
      editFirstArticle(seed, (article) => {
        address = article.adres.current;
        article.tresc.push(tokenItem('Cena: {cena}'));
      }),
    );

    expect(step.status).not.toBe(0);
    expect(step.stderr).toContain(`article "${address}", field "tresc`);
    expect(step.stderr).toContain('{cena}');
    expect(existsSync(step.jsonFile)).toBe(false);
  });
});

// ---- What the browser's JavaScript may reach ------------------------------------------------

const extensions = ['', '.ts', '.tsx', '.js', '.mjs', '.json', '/index.ts', '/index.tsx'];

function resolveImport(from: string, specifier: string): string | undefined {
  const base = specifier.startsWith('@/') ? path.join(src, specifier.slice(2)) : specifier.startsWith('.') ? path.resolve(path.dirname(from), specifier) : undefined;
  if (!base) return undefined;
  return extensions.map((extension) => base + extension).find((file) => existsSync(file) && statSync(file).isFile());
}

/** The value imports of a module: `import type` and `export type` are left out, as the compiler drops them. */
function valueImports(source: string): string[] {
  return [...source.matchAll(/^(?:import|export)\s+(?!type\b)(?:[^;'"]*?\bfrom\s+)?'([^']+)'/gm)].map((match) => match[1]!);
}

/**
 * Every module and package a module brings into its bundle. A `'use server'` module stops the walk:
 * a client component receives only a reference to its actions, never its code.
 */
function reachable(entry: string): { files: Set<string>; packages: Set<string> } {
  const files = new Set<string>();
  const packages = new Set<string>();
  const queue = [entry];
  while (queue.length > 0) {
    const file = queue.pop()!;
    if (files.has(file)) continue;
    files.add(file);
    if (!/\.(tsx?|m?js)$/.test(file)) continue;
    const source = readFileSync(file, 'utf8');
    if (file !== entry && /^\s*['"]use server['"]/.test(source)) continue;
    for (const specifier of valueImports(source)) {
      const resolved = resolveImport(file, specifier);
      if (resolved) queue.push(resolved);
      else if (!specifier.startsWith('.') && !specifier.startsWith('@/')) packages.add(specifier);
      else throw new Error(`${path.relative(root, file)}: cannot resolve ${specifier}`);
    }
  }
  return { files, packages };
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

describe('client components', () => {
  const loadsContent = ['content/content.ts', 'content/content.generated.json', 'components/rich-text.tsx'].map((file) => path.join(src, file));
  const serverOnlyPackages = ['@portabletext/react', '@sanity/client'];

  it('reach neither the content JSON nor @portabletext/react, directly or through another module', () => {
    const clients = sourceFiles(src).filter((file) => /^\s*['"]use client['"]/.test(readFileSync(file, 'utf8')));
    const names = clients.map((file) => path.relative(src, file).replaceAll('\\', '/'));
    expect(names).toEqual(expect.arrayContaining(['contact-form/contact-form.tsx', 'patient/scale-catalogue.tsx', 'sections/reviews.tsx', 'sections/stats.tsx']));

    for (const [index, client] of clients.entries()) {
      const { files, packages } = reachable(client);
      expect(loadsContent.filter((file) => files.has(file)), names[index]).toEqual([]);
      expect([...packages].filter((name) => serverOnlyPackages.some((server) => name === server || name.startsWith(`${server}/`))), names[index]).toEqual([]);
    }

    // The walk itself finds the content where a server module uses it.
    const page = reachable(path.join(src, 'app', 'page.tsx'));
    expect(loadsContent.every((file) => page.files.has(file))).toBe(true);
    expect(page.packages).toContain('@portabletext/react');
  });
});
