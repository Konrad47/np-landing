// The build-time content step: reads the content from Sanity (live) or from the committed seed,
// checks it with the schema made from the content model, and writes
// src/content/content.generated.json and public/materialy/*.pdf. Both are generated and ignored
// by git. The pages read the JSON at build time; nothing is fetched at request time.
//
//   node scripts/content.ts              live when SANITY_PROJECT_ID and SANITY_DATASET are set, else the seed
//   node scripts/content.ts --snapshot   always the seed (tests and type checks)
//
// Run by Node's type stripping: relative `.ts` imports, `import type` for types, erasable syntax only.
// Any failure exits non-zero before a file is written, so a broken publish never reaches a build.

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { PdfFile } from '../src/content/model.ts';
import { documentTypes, pdfMagic, pdfMaxBytes, pdfMimeType } from '../src/content/model.ts';
import type { Content } from '../src/content/schema.ts';
import { parseContent } from '../src/content/schema.ts';
import { pdfHref, scoringCardsHref } from '../src/content/shared.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const seedFile = path.join(root, 'assets', 'content', 'seed.ndjson');
export const jsonFile = path.join(root, 'src', 'content', 'content.generated.json');
export const pdfDir = path.join(root, 'public', 'materialy');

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

/** Reads the published documents and the PDF assets they use, in one query. */
async function readLive(source: { projectId: string; dataset: string }): Promise<{ documents: SanityDocument[]; files: FileAsset[] }> {
  const { createClient } = await import('@sanity/client');
  // No token: the dataset is public, and the build only reads published documents.
  const client = createClient({ projectId: source.projectId, dataset: source.dataset, apiVersion, useCdn: false, perspective: 'published' });
  const query = `{
    "documents": *[_type in $types && _id == _type],
    "files": *[_type == "sanity.fileAsset" && count(*[_id == "kwestionariusze" && references(^._id)]) > 0]{ _id, url, mimeType, size }
  }`;
  try {
    return await client.fetch<{ documents: SanityDocument[]; files: FileAsset[] }>(query, { types: documentTypes });
  } catch (error) {
    throw new Error(`Could not read the content from Sanity (project ${source.projectId}, dataset ${source.dataset}): ${(error as Error).message}`);
  }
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

function clean(value: unknown, files: ReadonlyMap<string, FileAsset>, seedDir: string): unknown {
  if (Array.isArray(value)) return value.map((item) => clean(item, files, seedDir));
  if (value === null || typeof value !== 'object') return value;
  const object = value as Record<string, unknown>;
  if (object._type === 'slug') return object.current;
  if (object._type === 'file') return resolveFile(object, files, seedDir);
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

/**
 * The documents as the content schema expects them: one entry per document type, Sanity's own
 * fields removed, slugs flattened to their text and file fields resolved to their asset (live) or
 * to the seed's file next to it (seed). Not yet checked: pass the result to `parseContent`.
 */
export function toContentInput(documents: readonly SanityDocument[], files: readonly FileAsset[] = [], seedDir: string = path.dirname(seedFile)): Record<string, unknown> {
  const byId = new Map(files.map((file) => [file._id, file]));
  const input: Record<string, unknown> = {};
  for (const type of documentTypes) {
    const document = documents.find((d) => d._id === type && d._type === type);
    if (document) input[type] = clean(document, byId, seedDir);
  }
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

async function loadPdf(url: string, name: string): Promise<Uint8Array> {
  if (url.startsWith('file:')) return readFileSync(fileURLToPath(url));
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not download ${name} from ${url}: HTTP ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

// ---- The step ----------------------------------------------------------------------------

export type RunOptions = {
  argv: readonly string[];
  env: Readonly<Record<string, string | undefined>>;
  jsonFile?: string;
  pdfDir?: string;
  seedFile?: string;
};

/** Reads, checks and writes the content. Every check runs before the first file is written. */
export async function run(options: RunOptions): Promise<{ source: 'snapshot' | 'live'; pdfs: number }> {
  const source = chooseSource(options.argv, options.env);
  const seed = options.seedFile ?? seedFile;
  const input = source.kind === 'seed' ? toContentInput(readSeed(seed), [], path.dirname(seed)) : await readLive(source).then((live) => toContentInput(live.documents, live.files));
  const content = parseContent(input);

  const pdfs = await Promise.all(
    pdfFiles(content).map(async (pdf) => {
      const bytes = await loadPdf(pdf.file.url, pdf.name);
      checkPdf(bytes, pdf.name);
      // The generated file names the served address, not a Sanity or local one.
      Object.assign(pdf.file, { url: pdf.href, mimeType: pdfMimeType, size: bytes.length });
      return { name: pdf.name, bytes };
    }),
  );

  const kind = source.kind === 'seed' ? 'snapshot' : 'live';
  const outJson = options.jsonFile ?? jsonFile;
  const outPdfs = options.pdfDir ?? pdfDir;
  mkdirSync(path.dirname(outJson), { recursive: true });
  writeFileSync(outJson, `${JSON.stringify({ source: kind, ...content }, null, 2)}\n`);
  rmSync(outPdfs, { recursive: true, force: true });
  mkdirSync(outPdfs, { recursive: true });
  for (const pdf of pdfs) writeFileSync(path.join(outPdfs, pdf.name), pdf.bytes);
  return { source: kind, pdfs: pdfs.length };
}

if (import.meta.main) {
  try {
    const result = await run({ argv: process.argv.slice(2), env: process.env });
    const where = result.source === 'live' ? `live, dataset ${process.env.SANITY_DATASET?.trim()}` : 'snapshot, assets/content/seed.ndjson';
    console.log(`content: ${where}; ${result.pdfs} PDFs in public/materialy/`);
  } catch (error) {
    console.error(`content: ${(error as Error).message}`);
    process.exitCode = 1;
  }
}
