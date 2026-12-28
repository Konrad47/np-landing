import { spawnSync } from 'node:child_process';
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

/**
 * What a run of the step is given besides the seed: its arguments, its settings and a booking overlay.
 * `sanity`, when given, makes the step read "Sanity" (it then needs the Sanity settings in `env` and no
 * `--snapshot`): a stand-in client answers with the seed copy, with these ndjson documents' top-level
 * fields laid over it by `_id`. `calcom` is the HTTP status every `fetch` gets, with `calcomAnswer` as
 * its JSON body; without it a `fetch`
 * fails. Either way each `fetch` is written to stderr as `fetch: <address>`, and nothing reaches the network.
 */
type StepOptions = { argv?: string[]; env?: Record<string, string>; overlay?: string; formOverlay?: string; sanity?: string; calcom?: number; calcomAnswer?: unknown };

/** ndjson documents with the top-level fields of `overlay`'s documents laid over them by `_id`. */
function layOver(documents: string, overlay: string): Record<string, unknown>[] {
  const parse = (text: string) => text.split('\n').filter((line) => line.trim() !== '').map((line) => JSON.parse(line) as Record<string, unknown>);
  const byId = new Map(parse(overlay).map((document) => [document._id, document]));
  return parse(documents).map((document) => ({ ...document, ...byId.get(document._id) }));
}

/**
 * Runs `scripts/content.ts` (its `main`, as `npm run content` does) on a copy of the seed changed by
 * `edit` (unchanged when `edit` is null), writing into a temporary folder. The copy's PDFs and covers
 * point at the committed ones, so nothing is copied but the seed itself. `overlay`, when given, is
 * written there as the booking overlay file, and `formOverlay` as the form overlay file.
 */
function runContentStep(
  edit: ((seed: string) => string) | null,
  { argv = ['--snapshot'], env = {}, overlay, formOverlay, sanity, calcom, calcomAnswer = {} }: StepOptions = {},
): { status: number; stderr: string; jsonFile: string; pdfDir: string } {
  const dir = mkdtempSync(path.join(tmpdir(), 'content-step-'));
  temporary.push(dir);
  const pdfs = path.join(root, 'assets', 'content', 'materialy').replaceAll('\\', '/');
  const original = readFileSync(path.join(root, 'assets', 'content', 'seed.ndjson'), 'utf8');
  const changed = edit ? edit(original) : original;
  if (edit) expect(changed, 'the edit changes the copy of the seed').not.toBe(original);
  const covers = path.join(root, 'assets', 'content', 'okladki').replaceAll('\\', '/');
  const seedFile = path.join(dir, 'seed.ndjson');
  const seed = changed.replaceAll('file@file://./materialy/', `file@file://${pdfs}/`).replaceAll('image@file://./okladki/', `image@file://${covers}/`);
  writeFileSync(seedFile, seed);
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
  const formOverlayFile = path.join(dir, 'form-on.ndjson');
  if (formOverlay !== undefined) writeFileSync(formOverlayFile, formOverlay);
  const options = JSON.stringify({ argv, env, seedFile, jsonFile, pdfDir, coverDir, bookingOverlayFile, formOverlayFile });
  const prelude: string[] = [];
  if (sanity !== undefined) {
    // The live query's answer, all documents under `documents`: the step reads them all alike.
    const answerFile = path.join(dir, 'sanity-answer.json');
    writeFileSync(answerFile, JSON.stringify({ documents: layOver(seed, sanity), files: [], articles: [], topics: [] }));
    const client = path.join(dir, 'sanity-client.mjs');
    writeFileSync(
      client,
      `import { readFileSync } from 'node:fs';\nexport function createClient() { return { fetch: async () => JSON.parse(readFileSync(${JSON.stringify(answerFile)}, 'utf8')) }; }\n`,
    );
    const url = JSON.stringify(pathToFileURL(client).href);
    prelude.push(
      `(await import('node:module')).registerHooks({ resolve: (specifier, context, next) => (specifier === '@sanity/client' ? { url: ${url}, shortCircuit: true } : next(specifier, context)) });`,
    );
  }
  const fetchAnswer = calcom === undefined ? `throw new Error('no network in this test')` : `return new Response(${JSON.stringify(JSON.stringify(calcomAnswer))}, { status: ${calcom} })`;
  prelude.push(`globalThis.fetch = async (address) => { process.stderr.write(\`fetch: \${address}\\n\`); ${fetchAnswer}; };`);
  const code = `${prelude.join('\n')}\nconst m = await import(${JSON.stringify(script)}); await m.main(${options});`;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: root, encoding: 'utf8' });
  return { status: result.status ?? 1, stderr: result.stderr, jsonFile, pdfDir };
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
  bookingTypes: unknown[];
};

describe('the booking test build', { timeout: stepTimeout }, () => {
  it('merges the overlay into the seed documents by _id, top-level fields only, only with BOOKING_TEST_BUILD=1', () => {
    const on = runContentStep(null, { env: { BOOKING_TEST_BUILD: '1' }, overlay: bookingOverlay });
    expect(on.status, on.stderr).toBe(0);
    const generated = JSON.parse(readFileSync(on.jsonFile, 'utf8')) as BookingContent;
    expect(generated.kalendarzRezerwacji.wlaczony).toBe(true);
    expect(generated.kalendarzRezerwacji.linkDoRezerwacji).toBe('https://cal.com/test-gabinet');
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

const formOverlay = readFileSync(path.join(root, 'tests', 'fixtures', 'form-on.ndjson'), 'utf8');

type SwitchContent = {
  kontakt: { formularzWlaczony?: boolean; naglowekKarty: string };
  opinieNaglowek: { wlaczony?: boolean };
  faqNaglowek: { wlaczony?: boolean };
  terminy: { wlaczony?: boolean };
  dlaPacjenta: { wlaczony?: boolean };
  oMnie: { wlaczony?: boolean };
  kalendarzRezerwacji: { wlaczony: boolean };
};

describe('the form test build', { timeout: stepTimeout }, () => {
  it('lays tests/fixtures/form-on.ndjson over the seed only with FORM_TEST_BUILD=1: the form on, four parts hidden', () => {
    const on = runContentStep(null, { env: { FORM_TEST_BUILD: '1' }, formOverlay });
    expect(on.status, on.stderr).toBe(0);
    const generated = JSON.parse(readFileSync(on.jsonFile, 'utf8')) as SwitchContent;
    expect(generated.kontakt.formularzWlaczony).toBe(true);
    for (const part of ['opinieNaglowek', 'faqNaglowek', 'terminy', 'dlaPacjenta'] as const) expect(generated[part].wlaczony, part).toBe(false);
    // The rest comes from the seed.
    expect(generated.oMnie.wlaczony).toBe(true);
    expect(generated.kontakt.naglowekKarty).toBe('Zadzwoń lub napisz');

    const off = runContentStep(null, { env: { FORM_TEST_BUILD: '' }, formOverlay });
    expect(off.status, off.stderr).toBe(0);
    const seedOnly = JSON.parse(readFileSync(off.jsonFile, 'utf8')) as SwitchContent;
    expect(seedOnly.kontakt.formularzWlaczony).toBe(false);
    expect(seedOnly.terminy.wlaczony).toBe(true);
  });

  it('combines with the booking overlay', () => {
    const step = runContentStep(null, { env: { FORM_TEST_BUILD: '1', BOOKING_TEST_BUILD: '1' }, overlay: bookingOverlay, formOverlay });
    expect(step.status, step.stderr).toBe(0);
    const generated = JSON.parse(readFileSync(step.jsonFile, 'utf8')) as SwitchContent;
    expect(generated.kontakt.formularzWlaczony).toBe(true);
    expect(generated.terminy.wlaczony).toBe(false);
    expect(generated.kalendarzRezerwacji.wlaczony).toBe(true);
  });

  it('cannot be used with Sanity', () => {
    const env = { FORM_TEST_BUILD: '1', SANITY_PROJECT_ID: 'abc123', SANITY_DATASET: 'production' };
    const step = runContentStep(null, { argv: [], env, formOverlay });
    expect(step.status).not.toBe(0);
    expect(step.stderr).toContain('FORM_TEST_BUILD=1 cannot be used with Sanity. Leave SANITY_PROJECT_ID and SANITY_DATASET empty.');
    expect(existsSync(step.jsonFile)).toBe(false);
  });
});

/** The booking overlay with the calendar switch and the link of Kalendarz rezerwacji set. */
function bookingWith(calendar: { wlaczony: boolean; link: string }): string {
  return bookingOverlay
    .split('\n')
    .map((line) => {
      if (!line.includes('"_id":"kalendarzRezerwacji"')) return line;
      return JSON.stringify({ ...(JSON.parse(line) as object), wlaczony: calendar.wlaczony, linkDoRezerwacji: calendar.link });
    })
    .join('\n');
}

/** Builds from "Sanity" (a stand-in client, see `runContentStep`), never from the seed. */
const sanityEnv = { SANITY_PROJECT_ID: 'abc123', SANITY_DATASET: 'production' };
/** A Cal.com user the fixture does not hold. */
const otherUser = 'inny-gabinet';

describe('the consultation types', { timeout: stepTimeout }, () => {
  it('are not requested with the calendar off or a one-event link, and the list is empty', () => {
    const off = runContentStep(null, { argv: [], env: sanityEnv, sanity: bookingWith({ wlaczony: false, link: `https://cal.com/${otherUser}` }), calcom: 200 });
    const oneEvent = runContentStep(null, { argv: [], env: sanityEnv, sanity: bookingWith({ wlaczony: true, link: `https://cal.com/${otherUser}/konsultacja` }), calcom: 200 });

    for (const step of [off, oneEvent]) {
      expect(step.status, step.stderr).toBe(0);
      expect(step.stderr).not.toContain('fetch:');
      const generated = JSON.parse(readFileSync(step.jsonFile, 'utf8')) as BookingContent & { source: string };
      expect(generated.source).toBe('live');
      expect(generated.bookingTypes).toEqual([]);
    }
  });

  it('are read from Cal.com in a live build with a profile link, and a profile without public types still builds', () => {
    const item = (slug: string, hidden = false) => ({ id: 7, slug, title: slug, lengthInMinutes: 30, price: 100, currency: 'pln', hidden });
    const live = (data: unknown[]) => {
      const sanity = bookingWith({ wlaczony: true, link: `https://cal.com/${otherUser}` });
      const step = runContentStep(null, { argv: [], env: sanityEnv, sanity, calcom: 200, calcomAnswer: { status: 'success', data } });
      expect(step.status, step.stderr).toBe(0);
      expect(step.stderr).toContain(`fetch: https://api.cal.com/v2/event-types?username=${otherUser}`);
      return (JSON.parse(readFileSync(step.jsonFile, 'utf8')) as BookingContent).bookingTypes;
    };

    const kept = (slug: string) => ({ slug, title: slug, minutes: 30, description: '', price: 100, currency: 'pln' });
    expect(live([item('zebra'), item('ukryta', true), item('alfa')])).toStrictEqual([kept('zebra'), kept('alfa')]);
    expect(live([])).toEqual([]);
  });

  it('come from the fixture in the booking test build, in its order, without a request', () => {
    const step = runContentStep(null, { env: { BOOKING_TEST_BUILD: '1' }, overlay: bookingOverlay });
    expect(step.status, step.stderr).toBe(0);
    expect(step.stderr).not.toContain('fetch:');

    const generated = JSON.parse(readFileSync(step.jsonFile, 'utf8')) as BookingContent;
    expect(generated.bookingTypes).toStrictEqual([
      {
        slug: 'konsultacja-online',
        title: 'Konsultacja online',
        minutes: 50,
        description: 'Rozmowa przez internet o tym, z czym przychodzisz, i o możliwych dalszych krokach.',
        price: 15000,
        currency: 'pln',
      },
      {
        slug: 'sesja-diagnostyczna',
        title: 'Sesja diagnostyczna',
        minutes: 90,
        description: 'Spotkanie testowe: wstępne rozpoznanie trudności i ustalenie planu diagnozy.',
        price: 0,
        currency: 'pln',
      },
    ]);
  });

  it('stop a seed build whose calendar is on with another user’s profile, and nothing is written', () => {
    const step = runContentStep(null, { env: { BOOKING_TEST_BUILD: '1' }, overlay: bookingWith({ wlaczony: true, link: `https://cal.com/${otherUser}` }) });

    expect(step.status).toBe(1);
    expect(step.stderr).toMatch(/^content: /m);
    expect(step.stderr).toContain(otherUser);
    expect(step.stderr).toContain('test-gabinet');
    expect(step.stderr).toContain('SANITY_PROJECT_ID');
    expect(step.stderr).toContain('SANITY_DATASET');
    expect(step.stderr).not.toContain('fetch:');
    expect(existsSync(step.jsonFile)).toBe(false);
    expect(existsSync(step.pdfDir)).toBe(false);
  });

  it('do not stop a seed build with another user’s profile while the calendar is off', () => {
    const step = runContentStep((seed) =>
      seed.replace('"_type":"kalendarzRezerwacji","wlaczony":false', `"_type":"kalendarzRezerwacji","wlaczony":false,"linkDoRezerwacji":"https://cal.com/${otherUser}"`),
    );

    expect(step.status, step.stderr).toBe(0);
    const generated = JSON.parse(readFileSync(step.jsonFile, 'utf8')) as BookingContent;
    expect(generated.kalendarzRezerwacji.linkDoRezerwacji).toBe(`https://cal.com/${otherUser}`);
    expect(generated.bookingTypes).toEqual([]);
  });

  it('stop a live build when Cal.com answers with an error, and nothing is written', () => {
    const step = runContentStep(null, { argv: [], env: sanityEnv, sanity: bookingWith({ wlaczony: true, link: `https://cal.com/${otherUser}` }), calcom: 500 });

    expect(step.status).toBe(1);
    expect(step.stderr).toContain(`fetch: https://api.cal.com/v2/event-types?username=${otherUser}`);
    expect(step.stderr).toContain(`content: Could not read the consultation types from Cal.com for user ${otherUser}: HTTP 500`);
    expect(existsSync(step.jsonFile)).toBe(false);
    expect(existsSync(step.pdfDir)).toBe(false);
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
