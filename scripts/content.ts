// The build-time content step: reads the content from Sanity (live) or from the committed seed,
// checks it with the schema made from the content model, and writes
// src/content/content.generated.json, public/materialy/*.pdf and the article covers in
// public/img/artykuly/. All are generated and ignored by git. The pages read the JSON at build time;
// nothing is fetched at request time.
//
//   node scripts/content.ts              live when SANITY_PROJECT_ID and SANITY_DATASET are set, else the seed
//   node scripts/content.ts --snapshot   always the seed (tests and type checks)
//
// With BOOKING_TEST_BUILD=1 the seed's documents get the fields of tests/fixtures/booking-on.ndjson,
// which switch the booking calendar, the terms and the business details on for the booking test build.
// With FORM_TEST_BUILD=1 they get those of tests/fixtures/form-on.ndjson, which switch the contact form
// on and hide Opinie, FAQ, Terminy and Dla pacjenta for the form test build. Both may apply together.
//
// With the calendar on and a Cal.com profile link, the public consultation types are read too: from
// Cal.com for a live build, from tests/fixtures/booking-types.json for a seed build.
//
// Run by Node's type stripping: relative `.ts` imports, `import type` for types, erasable syntax only.
// Any failure exits non-zero before a file is written, so a broken publish never reaches a build.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import type { ConsultationType } from '../src/booking/consultation-types.ts';
import { checkEventTypes, readEventTypes } from '../src/booking/event-types.ts';
import type { ImageFile, PdfFile } from '../src/content/model.ts';
import { checkImageAsset, documentTypes, parseBookingLink, pdfMagic, pdfMaxBytes, pdfMimeType } from '../src/content/model.ts';
import type { Content, Cover } from '../src/content/schema.ts';
import { describeIssue, missingTopicPrefix, parseContent } from '../src/content/schema.ts';
import { pdfHref, scoringCardsHref } from '../src/content/shared.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const seedFile = path.join(root, 'assets', 'content', 'seed.ndjson');
export const jsonFile = path.join(root, 'src', 'content', 'content.generated.json');
export const pdfDir = path.join(root, 'public', 'materialy');
export const coverDir = path.join(root, 'public', 'img', 'artykuly');
export const bookingOverlayFile = path.join(root, 'tests', 'fixtures', 'booking-on.ndjson');
export const formOverlayFile = path.join(root, 'tests', 'fixtures', 'form-on.ndjson');
/** Cal.com's event-types answer for one fictitious user, read by seed builds in place of Cal.com. */
export const bookingTypesFile = path.join(root, 'tests', 'fixtures', 'booking-types.json');
/** The only user whose types the fixture holds; a test passing its own fixture writes it for this user too. */
export const bookingTypesUser = 'test-gabinet';

/** A dated API version, so a later change of Sanity's API cannot change what the query returns. */
const apiVersion = '2026-12-01';

export type SanityDocument = { _id: string; _type: string; [field: string]: unknown };
export type FileAsset = { _id: string; url: string; mimeType?: string; size?: number };
export type Source = { kind: 'seed' } | { kind: 'live'; projectId: string; dataset: string };

// ---- Source ------------------------------------------------------------------------------

/**
 * `--snapshot`, or neither setting → the seed; both → live; only one → an error naming the
 * missing one. An empty value counts as unset, as GitHub passes an unset variable as "".
 */
export function chooseSource(argv: readonly string[], env: Readonly<Record<string, string | undefined>>): Source {
  if (argv.includes('--snapshot')) return { kind: 'seed' };
  const projectId = env.SANITY_PROJECT_ID?.trim() ?? '';
  const dataset = env.SANITY_DATASET?.trim() ?? '';
  if (!projectId && !dataset) return { kind: 'seed' };
  if (!projectId || !dataset) {
    const missing = projectId ? 'SANITY_DATASET' : 'SANITY_PROJECT_ID';
    const present = projectId ? 'SANITY_PROJECT_ID' : 'SANITY_DATASET';
    throw new Error(`${present} is set but ${missing} is not. Set both to build from Sanity, or neither to build from the seed.`);
  }
  return { kind: 'live', projectId, dataset };
}

// ---- Reading -----------------------------------------------------------------------------

/** The seed's documents, one per line. */
export function readSeed(file: string = seedFile): SanityDocument[] {
  return readFileSync(file, 'utf8')
    .split('\n')
    .map((line, index) => ({ line: line.trim(), number: index + 1 }))
    .filter(({ line }) => line !== '')
    .map(({ line, number }) => {
      try {
        return JSON.parse(line) as SanityDocument;
      } catch (error) {
        throw new Error(`${path.basename(file)}, line ${number}: ${(error as Error).message}`);
      }
    });
}

/**
 * The seed's documents with the overlay's top-level fields laid over them, matched by `_id`. Nested
 * objects are replaced whole. An overlay document the seed does not have is an error, so a renamed
 * document cannot leave the test build quietly switched off.
 */
export function mergeOverlay(documents: readonly SanityDocument[], overlay: readonly SanityDocument[], file: string): SanityDocument[] {
  const ids = new Set(documents.map((document) => document._id));
  const unknown = overlay.find((document) => !ids.has(document._id));
  if (unknown) throw new Error(`${path.basename(file)}: the seed has no document with _id "${unknown._id}". The overlay may only change the seed's documents.`);
  const byId = new Map(overlay.map((document) => [document._id, document]));
  return documents.map((document) => ({ ...document, ...byId.get(document._id) }));
}

type LiveContent = { documents: SanityDocument[]; files: FileAsset[]; articles: SanityDocument[]; topics: SanityDocument[] };

/**
 * Reads the published documents, the PDF assets they use, the articles with their cover's address
 * and type, and the topics in the order Natalia dragged them into, in one query.
 */
async function readLive(source: { projectId: string; dataset: string }): Promise<LiveContent> {
  const { createClient } = await import('@sanity/client');
  // No token: the dataset is public, and the build only reads published documents.
  const client = createClient({ projectId: source.projectId, dataset: source.dataset, apiVersion, useCdn: false, perspective: 'published' });
  const query = `{
    "documents": *[_type in $types && _id == _type],
    "files": *[_type == "sanity.fileAsset" && count(*[_id == "kwestionariusze" && references(^._id)]) > 0]{ _id, url, mimeType, size },
    "articles": *[_type == "artykul"]{ ..., okladka{ _type, asset->{ url, mimeType } } },
    "topics": *[_type == "tematArtykulu"] | order(orderRank)
  }`;
  try {
    return await client.fetch<LiveContent>(query, { types: documentTypes });
  } catch (error) {
    throw new Error(`Could not read the content from Sanity (project ${source.projectId}, dataset ${source.dataset}): ${(error as Error).message}`);
  }
}

/**
 * The public consultation types the calendar offers, in Cal.com's order. Read only when the calendar
 * is on with a profile link; a one-event link books that one event, and nothing is requested. A live
 * build asks Cal.com, a seed build reads the fixture through the same check, and only for its own
 * user. Throws when Cal.com does not give the expected answer, so nothing is written.
 */
async function readBookingTypes(settings: Content['kalendarzRezerwacji'], source: Source, fixture: string): Promise<ConsultationType[]> {
  const link = settings.wlaczony ? parseBookingLink(settings.linkDoRezerwacji ?? '') : null;
  if (!link || link.event !== undefined) return [];
  if (source.kind === 'live') return readEventTypes(link.user);
  if (link.user !== bookingTypesUser) {
    throw new Error(
      `The calendar is on with the Cal.com profile of ${link.user}, but this build reads the seed, and the seed's consultation types come from ${path.relative(root, fixture).replaceAll('\\', '/')}, which holds only those of ${bookingTypesUser}. Set SANITY_PROJECT_ID and SANITY_DATASET to build from Sanity, which reads the real consultations from Cal.com.`,
    );
  }
  return checkEventTypes(JSON.parse(readFileSync(fixture, 'utf8')) as unknown, bookingTypesUser);
}

// ---- Mapping to Content --------------------------------------------------------------------

/** Sanity's own fields that the content never holds. Link definitions keep `_key`: their marks point at it. */
const keptTypes = new Set(['block', 'span', 'link']);

function resolveFile(value: Record<string, unknown>, files: ReadonlyMap<string, FileAsset>, seedDir: string): PdfFile | undefined {
  const seedAsset = value._sanityAsset;
  if (typeof seedAsset === 'string') {
    const match = /^file@file:\/\/(.+)$/.exec(seedAsset);
    if (!match?.[1]) throw new Error(`Seed file field "${seedAsset}" must look like file@file://./materialy/<name>.pdf`);
    return { url: pathToFileURL(path.resolve(seedDir, match[1])).href, mimeType: pdfMimeType };
  }
  const ref = (value.asset as { _ref?: unknown } | undefined)?._ref;
  const asset = typeof ref === 'string' ? files.get(ref) : undefined;
  // Unresolved: left out, so the schema names the field as missing.
  return asset ? { url: asset.url, mimeType: asset.mimeType, size: asset.size } : undefined;
}

/**
 * An image field: the seed's `image@file://./okladki/<name>` as that file's `file:` address, or the
 * live query's dereferenced asset as its address and type. Unresolved: left out, so the schema names
 * the field as missing.
 */
function resolveImage(value: Record<string, unknown>, seedDir: string): ImageFile | undefined {
  const seedAsset = value._sanityAsset;
  if (typeof seedAsset === 'string') {
    const match = /^image@file:\/\/(.+)$/.exec(seedAsset);
    if (!match?.[1]) throw new Error(`Seed image field "${seedAsset}" must look like image@file://./okladki/<name>.png`);
    return { url: pathToFileURL(path.resolve(seedDir, match[1])).href };
  }
  const asset = value.asset as { url?: unknown; mimeType?: unknown } | null | undefined;
  if (typeof asset?.url !== 'string') return undefined;
  return typeof asset.mimeType === 'string' ? { url: asset.url, mimeType: asset.mimeType } : { url: asset.url };
}

function clean(value: unknown, files: ReadonlyMap<string, FileAsset>, seedDir: string): unknown {
  if (Array.isArray(value)) return value.map((item) => clean(item, files, seedDir));
  if (value === null || typeof value !== 'object') return value;
  const object = value as Record<string, unknown>;
  if (object._type === 'slug') return object.current;
  if (object._type === 'file') return resolveFile(object, files, seedDir);
  if (object._type === 'image') return resolveImage(object, seedDir);
  const type = typeof object._type === 'string' ? object._type : undefined;
  const result: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(object)) {
    if (key.startsWith('_')) {
      const keep = (key === '_type' && type && keptTypes.has(type)) || (key === '_key' && type === 'link');
      if (!keep) continue;
    }
    result[key] = clean(field, files, seedDir);
  }
  if (type === 'block') {
    result.style ??= 'normal';
    result.markDefs ??= [];
  }
  if (type === 'span') result.marks ??= [];
  return result;
}

/** The published documents of one collection type; drafts are left out. */
const publishedOfType = (documents: readonly SanityDocument[], type: string) => documents.filter((d) => d._type === type && !d._id.startsWith('drafts.'));

/** Topic order: by `orderRank`, which the Studio's drag-and-drop list keeps; a topic without one keeps its place. */
const byRank = (a: SanityDocument, b: SanityDocument) => {
  const [x, y] = [a.orderRank, b.orderRank];
  if (typeof x !== 'string' || typeof y !== 'string' || x === y) return 0;
  return x < y ? -1 : 1;
};

/**
 * The documents as the content schema expects them: one entry per document type, plus the lists
 * `articles` and `articleTopics` (topics by `orderRank`). Sanity's own fields are removed, slugs
 * flattened to their text, file and image fields resolved to their asset (live) or to the seed's
 * file next to it (seed). Each article's topic references become the topics' names, in the order
 * they were picked; a reference no published topic has becomes `missingTopicPrefix` and its id.
 * This runs before `clean`, which drops `_ref` and `_id`. Not yet checked: pass the result to
 * `parseContent`.
 */
export function toContentInput(documents: readonly SanityDocument[], files: readonly FileAsset[] = [], seedDir: string = path.dirname(seedFile)): Record<string, unknown> {
  const byId = new Map(files.map((file) => [file._id, file]));
  const input: Record<string, unknown> = {};
  for (const type of documentTypes) {
    const document = documents.find((d) => d._id === type && d._type === type);
    if (document) input[type] = clean(document, byId, seedDir);
  }
  const topics = publishedOfType(documents, 'tematArtykulu').sort(byRank);
  const topicNames = new Map(topics.map((topic) => [topic._id, topic.nazwa]));
  const withTopicNames = (article: SanityDocument): SanityDocument => {
    if (!Array.isArray(article.tematy)) return article;
    const tematy = article.tematy.map((reference: unknown) => {
      const ref = (reference as { _ref?: unknown } | null)?._ref;
      if (typeof ref !== 'string') return reference;
      return topicNames.has(ref) ? topicNames.get(ref) : `${missingTopicPrefix}${ref}`;
    });
    return { ...article, tematy };
  };
  input.articles = publishedOfType(documents, 'artykul').map((article) => clean(withTopicNames(article), byId, seedDir));
  input.articleTopics = topics.map((topic) => clean(topic, byId, seedDir));
  return input;
}

// ---- PDFs --------------------------------------------------------------------------------

/** The PDFs to serve: each questionnaire's as `<id>.pdf`, the scoring cards as `punktacja.pdf`. */
export function pdfFiles(content: Content): { name: string; href: string; file: PdfFile }[] {
  const list = [
    ...content.kwestionariusze.kwestionariusze.map((q) => ({ href: pdfHref({ id: q.identyfikator }), file: q.plikPdf })),
    { href: scoringCardsHref, file: content.kwestionariusze.kartyPunktacji },
  ].map((entry) => ({ ...entry, name: path.posix.basename(entry.href) }));
  const names = list.map((entry) => entry.name);
  const repeated = names.find((name, index) => names.indexOf(name) !== index);
  if (repeated) throw new Error(`Two PDFs would be served as /materialy/${repeated}. "punktacja" is kept for the scoring cards; give the questionnaire another Identyfikator.`);
  return list;
}

/** Throws unless the bytes are a PDF a Worker can serve. */
export function checkPdf(bytes: Uint8Array, name: string): void {
  const start = new TextDecoder('latin1').decode(bytes.subarray(0, pdfMagic.length));
  if (start !== pdfMagic) throw new Error(`${name} is not a PDF: it does not start with ${pdfMagic}`);
  if (bytes.length > pdfMaxBytes) throw new Error(`${name} is ${bytes.length} bytes, more than the 25 MiB a Worker serves`);
}

/** The bytes at a `file:` address (the seed) or an https one (Sanity's CDN, at build time only). */
async function loadBytes(url: string, name: string): Promise<Uint8Array> {
  if (url.startsWith('file:')) return readFileSync(fileURLToPath(url));
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not download ${name} from ${url}: HTTP ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

// ---- Covers ------------------------------------------------------------------------------

/** Covers are cropped from the centre to 16:10 for the page. */
const coverRatio = 16 / 10;
/** The WebP widths of a cover, never wider than its source. */
const coverWidths = [480, 800, 1200, 1600] as const;
const coverQuality = 80;
const sharingSize = { width: 1200, height: 630 } as const;
const sharingQuality = 85;
/** Every setting that shapes the files; part of each name's hash, so a change makes new names. */
const coverSettings = `16:10|webp-q${coverQuality}|${coverWidths.join(',')}|jpeg-q${sharingQuality}-${sharingSize.width}x${sharingSize.height}`;
const coverHref = (name: string) => `/img/artykuly/${name}`;

/** One article's cover, read and checked, with the names and sizes of its files; nothing written yet. */
export type PreparedCover = { adres: string; bytes: Uint8Array; cover: Cover };

/**
 * Reads every article's cover and checks that sharp can read it as a JPEG, PNG or WebP image. Works
 * out the files the page will use: WebP widths from `coverWidths` up to the source's width after the
 * 16:10 crop (one WebP at the source's own width when it is narrower than the first), and the sharing
 * JPEG, each named `<adres>-<hash>`, where the hash covers the bytes and the settings. Writes nothing,
 * so a refused cover stops the build before any file changes. A refusal names the article.
 */
export async function prepareCovers(content: Pick<Content, 'articles'>): Promise<PreparedCover[]> {
  return Promise.all(
    content.articles.map(async (article, index) => {
      const refuse = (message: string) => new Error(`Content check failed: ${describeIssue({ path: ['articles', index, 'okladka'], message }, content)}`);
      let bytes: Uint8Array;
      try {
        bytes = await loadBytes(article.okladka.url, `the cover of ${article.adres}`);
      } catch (error) {
        throw refuse(`could not read the image: ${(error as Error).message}`);
      }
      const meta = await sharp(bytes)
        .metadata()
        .catch(() => undefined);
      const problem = meta ? checkImageAsset({ mimeType: `image/${meta.format}` }) : 'To nie jest obraz.';
      if (!meta || problem) throw refuse(`${problem ?? ''} (the file is ${meta?.format ?? 'not an image'})`.trim());
      const { width, height } = meta.autoOrient;
      const croppedWidth = Math.min(width, Math.round(height * coverRatio));
      const fitting = coverWidths.filter((w) => w <= croppedWidth);
      const widths = fitting.length > 0 ? fitting : [croppedWidth];
      const hash = createHash('sha256').update(bytes).update(coverSettings).digest('hex').slice(0, 10);
      const files = widths.map((w) => ({ width: w, file: coverHref(`${article.adres}-${hash}-${w}.webp`) }));
      const widest = widths[widths.length - 1] ?? croppedWidth;
      const cover: Cover = {
        files,
        width: widest,
        height: Math.round(widest / coverRatio),
        sharing: { file: coverHref(`${article.adres}-udostepnianie-${hash}.jpg`), ...sharingSize },
      };
      return { adres: article.adres, bytes, cover };
    }),
  );
}

/**
 * Writes the prepared covers' files into `dir`, skipping those already there (their names carry the
 * hash), and removes every other file in `dir`. Each file is written under a temporary name and then
 * renamed, so an interrupted build never leaves a cut-off file under a name a later build skips.
 * Returns how many files it wrote.
 */
export async function writeCovers(prepared: readonly PreparedCover[], dir: string): Promise<number> {
  mkdirSync(dir, { recursive: true });
  const keep = new Set<string>();
  let written = 0;
  const put = async (href: string, make: () => Promise<Buffer>) => {
    const name = path.posix.basename(href);
    keep.add(name);
    const target = path.join(dir, name);
    if (existsSync(target)) return;
    writeFileSync(`${target}.tmp`, await make());
    renameSync(`${target}.tmp`, target);
    written += 1;
  };
  for (const { bytes, cover } of prepared) {
    for (const { width, file } of cover.files) {
      await put(file, () =>
        sharp(bytes)
          .autoOrient()
          .resize({ width, height: Math.round(width / coverRatio), fit: 'cover', position: 'centre' })
          .webp({ quality: coverQuality, effort: 6 })
          .toBuffer(),
      );
    }
    await put(cover.sharing.file, () =>
      sharp(bytes)
        .autoOrient()
        .resize({ ...sharingSize, fit: 'cover', position: 'centre' })
        .jpeg({ quality: sharingQuality, mozjpeg: true })
        .toBuffer(),
    );
  }
  // Files no current cover uses (an old hash, a removed article, a cut-off temporary file) go.
  for (const name of readdirSync(dir)) {
    if (!keep.has(name)) rmSync(path.join(dir, name), { recursive: true, force: true });
  }
  return written;
}

// ---- The step ----------------------------------------------------------------------------

export type RunOptions = {
  argv: readonly string[];
  env: Readonly<Record<string, string | undefined>>;
  jsonFile?: string;
  pdfDir?: string;
  coverDir?: string;
  seedFile?: string;
  /** Read only with BOOKING_TEST_BUILD=1; tests/fixtures/booking-on.ndjson by default. */
  bookingOverlayFile?: string;
  /** Read only with FORM_TEST_BUILD=1; tests/fixtures/form-on.ndjson by default. */
  formOverlayFile?: string;
  /** Read by seed builds with the calendar on and a profile link; tests/fixtures/booking-types.json by default. */
  bookingTypesFile?: string;
};

/** Reads, checks and writes the content. Every check runs before the first file is written. */
export async function run(options: RunOptions): Promise<{ source: 'snapshot' | 'live'; pdfs: number; articles: number; coverFiles: number; bookingTypes: number }> {
  const source = chooseSource(options.argv, options.env);
  const overlays = [
    { setting: 'BOOKING_TEST_BUILD', file: options.bookingOverlayFile ?? bookingOverlayFile },
    { setting: 'FORM_TEST_BUILD', file: options.formOverlayFile ?? formOverlayFile },
  ].filter(({ setting }) => options.env[setting] === '1');
  for (const { setting } of overlays) {
    if (source.kind === 'live') throw new Error(`${setting}=1 cannot be used with Sanity. Leave SANITY_PROJECT_ID and SANITY_DATASET empty.`);
  }
  const seed = options.seedFile ?? seedFile;
  const seedDocuments = () => overlays.reduce((documents, { file }) => mergeOverlay(documents, readSeed(file), file), readSeed(seed));
  const input =
    source.kind === 'seed'
      ? toContentInput(seedDocuments(), [], path.dirname(seed))
      : await readLive(source).then((live) => toContentInput([...live.documents, ...live.topics, ...live.articles], live.files));
  const content = parseContent(input);
  const bookingTypes = await readBookingTypes(content.kalendarzRezerwacji, source, options.bookingTypesFile ?? bookingTypesFile);

  const pdfs = await Promise.all(
    pdfFiles(content).map(async (pdf) => {
      const bytes = await loadBytes(pdf.file.url, pdf.name);
      checkPdf(bytes, pdf.name);
      // The generated file names the served address, not a Sanity or local one.
      Object.assign(pdf.file, { url: pdf.href, mimeType: pdfMimeType, size: bytes.length });
      return { name: pdf.name, bytes };
    }),
  );

  const covers = await prepareCovers(content);
  // The generated file names the served cover files, not a Sanity or local address.
  const articles = content.articles.map((article, index) => ({ ...article, okladka: covers[index]?.cover }));

  const kind = source.kind === 'seed' ? 'snapshot' : 'live';
  const outJson = options.jsonFile ?? jsonFile;
  const outPdfs = options.pdfDir ?? pdfDir;
  mkdirSync(path.dirname(outJson), { recursive: true });
  writeFileSync(outJson, `${JSON.stringify({ source: kind, ...content, articles, bookingTypes }, null, 2)}\n`);
  rmSync(outPdfs, { recursive: true, force: true });
  mkdirSync(outPdfs, { recursive: true });
  for (const pdf of pdfs) writeFileSync(path.join(outPdfs, pdf.name), pdf.bytes);
  const coverFiles = await writeCovers(covers, options.coverDir ?? coverDir);
  return { source: kind, pdfs: pdfs.length, articles: articles.length, coverFiles, bookingTypes: bookingTypes.length };
}

/** `run` with its report line, or `content: <message>` and exit code 1. The tests call it with their own folders. */
export async function main(options: RunOptions): Promise<void> {
  try {
    const result = await run(options);
    const overlays = [
      ...(options.env.BOOKING_TEST_BUILD === '1' ? ['tests/fixtures/booking-on.ndjson'] : []),
      ...(options.env.FORM_TEST_BUILD === '1' ? ['tests/fixtures/form-on.ndjson'] : []),
    ];
    const overlay = overlays.length > 0 ? ` with ${overlays.join(' and ')}` : '';
    const where = result.source === 'live' ? `live, dataset ${options.env.SANITY_DATASET?.trim()}` : `snapshot, assets/content/seed.ndjson${overlay}`;
    console.log(
      `content: ${where}; ${result.pdfs} PDFs in public/materialy/; ${result.articles} articles, ${result.coverFiles} new cover files in public/img/artykuly/; ${result.bookingTypes} consultation types`,
    );
  } catch (error) {
    console.error(`content: ${(error as Error).message}`);
    process.exitCode = 1;
  }
}

if (import.meta.main) await main({ argv: process.argv.slice(2), env: process.env });
