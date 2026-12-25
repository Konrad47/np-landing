import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { prepareCovers, readSeed, toContentInput, writeCovers, type SanityDocument } from '../../scripts/content.ts';
import { sortArticles, usedTopicsOf } from '@/content/content';
import { parseContent } from '@/content/schema';

// The articles path of the build step, on in-memory documents: the seed's fixed documents plus
// topics and articles made here, with covers made by sharp in a temporary folder.

const temporary: string[] = [];

function tempDir(): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'articles-build-'));
  temporary.push(dir);
  return dir;
}

afterEach(() => {
  vi.unstubAllGlobals();
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** The committed seed's fixed documents, without any article or topic it may hold. */
const fixedDocuments = readSeed().filter((d) => d._type !== 'artykul' && d._type !== 'tematArtykulu');

const block = (text: string) => [{ _type: 'block', _key: `k${text.length}`, style: 'normal', markDefs: [], children: [{ _type: 'span', _key: 's', text, marks: [] }] }];

function topic(slug: string, nazwa: string, orderRank: string): SanityDocument {
  return { _id: `tematArtykulu-${slug}`, _type: 'tematArtykulu', nazwa, orderRank };
}

function article(adres: string, fields: Record<string, unknown> = {}): SanityDocument {
  return {
    _id: `artykul-${adres}`,
    _type: 'artykul',
    tytul: `Tytuł ${adres}`,
    adres: { _type: 'slug', current: adres },
    data: '2026-12-01',
    tematy: [{ _type: 'reference', _key: 'a', _ref: 'tematArtykulu-sen' }],
    okladka: { _type: 'image', _sanityAsset: `image@file://./okladki/${adres}.png` },
    opisOkladki: 'Spokojne niebo nad łąką.',
    wstep: 'Krótki wstęp.',
    tresc: block('Treść artykułu.'),
    ...fields,
  };
}

const topics = [topic('lek', 'Lęk i stres', '0|100000:'), topic('adhd', 'ADHD', '0|200000:'), topic('sen', 'Sen', '0|300000:')];

/** Parses the fixed documents plus `extra`, resolving seed covers against `seedDir`. */
const parse = (extra: SanityDocument[], seedDir = tempDir()) => parseContent(toContentInput([...fixedDocuments, ...extra], [], seedDir));

/** A plain image of the given size and format, written to `<dir>/okladki/<name>`. */
async function image(dir: string, name: string, width: number, height: number, format: 'png' | 'jpeg' | 'gif'): Promise<Buffer> {
  const bytes = await sharp({ create: { width, height, channels: 3, background: { r: 208, g: 120, b: 98 } } })
    .toFormat(format)
    .toBuffer();
  mkdirSync(path.join(dir, 'okladki'), { recursive: true });
  writeFileSync(path.join(dir, 'okladki', name), bytes);
  return bytes;
}

describe('the build refuses broken articles and topics, naming them', () => {
  it('refuses two articles with the same address', () => {
    const twin = article('sen-a-stres', { _id: 'artykul-twin', tytul: 'Inny tytuł' });
    expect(() => parse([...topics, article('sen-a-stres'), twin])).toThrow(/article "sen-a-stres", field "adres" \(Adres strony\): .*same address/);
  });

  it('refuses two topics with the same name', () => {
    expect(() => parse([...topics, topic('sen-2', 'Sen', '0|400000:'), article('sen-a-stres')])).toThrow(/topic "Sen", field "nazwa" \(Nazwa\): .*same name/);
  });

  it('refuses a reference to a topic that is not published', () => {
    const orphan = article('sen-a-stres', { tematy: [{ _type: 'reference', _key: 'a', _ref: 'tematArtykulu-usuniety' }] });
    expect(() => parse([...topics, orphan])).toThrow(/article "sen-a-stres", field "tematy" \(Tematy\): .*"tematArtykulu-usuniety"/);
  });

  it('refuses an article without a cover or with a blank cover description, naming it by address, then title', () => {
    const withoutCover = article('bez-okladki');
    delete withoutCover.okladka;
    const errors = [
      () => parse([...topics, withoutCover]),
      () => parse([...topics, article('pusty-opis', { opisOkladki: '   ' })]),
      () => parse([...topics, article('x', { adres: undefined, tytul: 'Bez adresu', opisOkladki: '' })]),
    ].map((run) => {
      try {
        run();
        return 'no error';
      } catch (error) {
        return (error as Error).message;
      }
    });
    expect(errors[0]).toMatch(/article "bez-okladki", field "okladka" \(Okładka\): is required but missing/);
    expect(errors[1]).toMatch(/article "pusty-opis", field "opisOkladki" \(Opis okładki\): required text is empty/);
    expect(errors[2]).toMatch(/article "Bez adresu", field "/);
    for (const message of errors) expect(message, 'never an array index').not.toMatch(/\[\d+\]|"articles"/);
  });

  it('refuses a cover that is not a JPEG, PNG or WebP before any file is written', async () => {
    const dir = tempDir();
    await image(dir, 'gif-owa.png', 320, 200, 'gif');
    const content = parse([...topics, article('gif-owa')], dir);
    const covers = path.join(dir, 'covers');
    await expect(prepareCovers(content)).rejects.toThrow(/article "gif-owa", field "okladka" \(Okładka\): .*JPG, PNG lub WebP/);
    expect(existsSync(covers)).toBe(false);
  });
});

describe('articles and topics in order', () => {
  it('resolves topics in the order they were picked, reads a live cover, and sorts articles newest first, then by title', () => {
    const picked = article('sen-a-stres', {
      tematy: [
        { _type: 'reference', _key: 'a', _ref: 'tematArtykulu-sen' },
        { _type: 'reference', _key: 'b', _ref: 'tematArtykulu-lek' },
      ],
      // As the live query returns it: the asset dereferenced to its address and type.
      okladka: { _type: 'image', asset: { url: 'https://cdn.sanity.io/images/p/production/abc-1200x750.png', mimeType: 'image/png' } },
    });
    const content = parse([...topics, picked, article('b-starszy', { data: '2026-11-01' }), article('a-tego-samego-dnia', { tytul: 'Ala' }), article('nowszy', { data: '2026-12-20' })]);
    const resolved = content.articles.find((a) => a.adres === 'sen-a-stres');
    expect(resolved?.tematy).toEqual(['Sen', 'Lęk i stres']);
    expect(resolved?.okladka).toEqual({ url: 'https://cdn.sanity.io/images/p/production/abc-1200x750.png', mimeType: 'image/png' });
    expect(content.articleTopics.map((t) => t.nazwa)).toEqual(['Lęk i stres', 'ADHD', 'Sen']);
    expect(sortArticles(content.articles).map((a) => a.adres)).toEqual(['nowszy', 'a-tego-samego-dnia', 'sen-a-stres', 'b-starszy']);
  });

  it('lists only the topics some article uses, in the topic list’s order', () => {
    const content = parse([...topics, article('pierwszy', { tematy: [{ _type: 'reference', _key: 'a', _ref: 'tematArtykulu-sen' }, { _type: 'reference', _key: 'b', _ref: 'tematArtykulu-lek' }] })]);
    expect(usedTopicsOf(content.articles, content.articleTopics)).toEqual(['Lęk i stres', 'Sen']);
  });
});

describe('the cover step', () => {
  it('writes hashed WebP widths and the sharing JPEG, skips them on a second run and removes a stale file', async () => {
    const dir = tempDir();
    await image(dir, 'szeroki.png', 2000, 1000, 'png');
    await image(dir, 'maly.png', 300, 300, 'png');
    const live = await sharp({ create: { width: 1000, height: 700, channels: 3, background: '#e7d3c8' } }).jpeg().toBuffer();
    const fetched: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      fetched.push(url);
      return new Response(new Uint8Array(live), { status: 200 });
    });
    const liveCover = { _type: 'image', asset: { url: 'https://cdn.sanity.io/images/p/production/live-1000x700.jpg', mimeType: 'image/jpeg' } };
    const content = parse([...topics, article('szeroki'), article('maly'), article('z-sanity', { okladka: liveCover })], dir);

    const prepared = await prepareCovers(content);
    expect(fetched).toEqual(['https://cdn.sanity.io/images/p/production/live-1000x700.jpg']);
    const byAddress = Object.fromEntries(prepared.map((p) => [p.adres, p.cover]));
    expect(byAddress.szeroki?.files.map((f) => f.width)).toEqual([480, 800, 1200, 1600]);
    expect(byAddress.szeroki).toMatchObject({ width: 1600, height: 1000 });
    expect(byAddress['z-sanity']?.files.map((f) => f.width)).toEqual([480, 800]);
    expect(byAddress.maly?.files.map((f) => f.width)).toEqual([300]);
    expect(byAddress.maly).toMatchObject({ width: 300, height: 188 });
    for (const cover of Object.values(byAddress)) {
      for (const file of cover.files) expect(file.file).toMatch(/^\/img\/artykuly\/[a-z0-9-]+-[0-9a-f]{10}-\d+\.webp$/);
      expect(cover.sharing).toMatchObject({ width: 1200, height: 630 });
      expect(cover.sharing.file).toMatch(/^\/img\/artykuly\/[a-z0-9-]+-udostepnianie-[0-9a-f]{10}\.jpg$/);
    }

    const out = path.join(dir, 'artykuly');
    mkdirSync(out);
    writeFileSync(path.join(out, 'stary-0123456789-480.webp'), 'stale');
    expect(await writeCovers(prepared, out)).toBe(4 + 2 + 1 + 3);
    const names = readdirSync(out).sort();
    expect(names).toEqual(prepared.flatMap((p) => [...p.cover.files.map((f) => f.file), p.cover.sharing.file]).map((f) => path.posix.basename(f)).sort());
    const wide = byAddress.szeroki!.files[3]!;
    // Read from a buffer: sharp given a path keeps the file open on Windows, and the folder could not be removed.
    expect(await sharp(readFileSync(path.join(out, path.posix.basename(wide.file)))).metadata()).toMatchObject({ format: 'webp', width: 1600, height: 1000 });
    const share = byAddress.szeroki!.sharing;
    expect(await sharp(readFileSync(path.join(out, path.posix.basename(share.file)))).metadata()).toMatchObject({ format: 'jpeg', width: 1200, height: 630 });

    const before = statSync(path.join(out, path.posix.basename(wide.file))).mtimeMs;
    expect(await writeCovers(prepared, out)).toBe(0);
    expect(statSync(path.join(out, path.posix.basename(wide.file))).mtimeMs).toBe(before);
  });
});
