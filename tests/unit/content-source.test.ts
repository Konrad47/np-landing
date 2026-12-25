import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { chooseSource, checkPdf, readSeed, toContentInput, type SanityDocument } from '../../scripts/content.ts';
import { documentTypes, pdfMaxBytes } from '@/content/model';
import { parseContent } from '@/content/schema';

const root = fileURLToPath(new URL('../../', import.meta.url));
const temporary: string[] = [];

function tempDir(): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'content-source-'));
  temporary.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** The seed as the live dataset would hold it: file fields point at asset documents, ids are slugs. */
function asLive(documents: SanityDocument[]): { documents: SanityDocument[]; files: { _id: string; url: string; mimeType: string; size: number }[] } {
  const files: { _id: string; url: string; mimeType: string; size: number }[] = [];
  const documentsLive = JSON.parse(JSON.stringify(documents), (_key, value: unknown) => {
    if (value && typeof value === 'object' && '_sanityAsset' in value && (value as { _type?: unknown })._type === 'file') {
      const id = `file-${files.length}-pdf`;
      files.push({ _id: id, url: `https://cdn.sanity.io/files/p/production/${id}.pdf`, mimeType: 'application/pdf', size: 1234 });
      return { _type: 'file', asset: { _type: 'reference', _ref: id } };
    }
    return value;
  }) as SanityDocument[];
  return { documents: documentsLive.map((d) => ({ ...d, _rev: 'abc', _updatedAt: '2026-12-23T10:00:00Z' })), files };
}

describe('content source', () => {
  it('reads a seed that the content schema accepts, with today’s lists', () => {
    const content = parseContent(toContentInput(readSeed()));

    expect(content.opinie.opinie).toHaveLength(15);
    expect(content.kwestionariusze.kwestionariusze.map((q) => q.identyfikator)).toEqual(['asrs', 'aq', 'phq-9', 'mdq', 'itq', 'oci', 'bsl-23', 'lsas', 'dudit', 'pgsi']);
    expect(content.pytaniaFaq.pytania).toHaveLength(5);
    expect(content.diagnozaAdhd.cena).toBe(1000);
    expect(content.kwestionariusze.kartyPunktacji.url).toMatch(/^file:.*\/assets\/content\/materialy\/punktacja\.pdf$/);
  });

  it('reads 4 articles, 5 topics and the 19 fixed documents from the seed, with every cover file present', () => {
    const documents = readSeed();
    const content = parseContent(toContentInput(documents));

    expect(content.articles).toHaveLength(4);
    expect(content.articleTopics.map((t) => t.nazwa)).toEqual(['Lęk i stres', 'ADHD', 'Diagnoza', 'Sen', 'Pierwsza wizyta']);
    expect(documentTypes).toHaveLength(19);
    expect(documents.filter((d) => d._id === d._type)).toHaveLength(19);
    for (const { adres, okladka } of content.articles) expect(existsSync(new URL(okladka.url)), adres).toBe(true);
  });

  it('chooses the seed without settings, live with both, and names the one setting that is missing', () => {
    expect(chooseSource([], {})).toEqual({ kind: 'seed' });
    expect(chooseSource([], { SANITY_PROJECT_ID: '', SANITY_DATASET: '' })).toEqual({ kind: 'seed' });
    expect(chooseSource([], { SANITY_PROJECT_ID: 'abc123', SANITY_DATASET: 'production' })).toEqual({ kind: 'live', projectId: 'abc123', dataset: 'production' });
    expect(() => chooseSource([], { SANITY_PROJECT_ID: 'abc123' })).toThrow(/SANITY_DATASET/);
    expect(() => chooseSource([], { SANITY_DATASET: 'production', SANITY_PROJECT_ID: ' ' })).toThrow(/SANITY_PROJECT_ID/);
  });

  it('uses the seed with --snapshot, whatever the settings say', () => {
    expect(chooseSource(['--snapshot'], { SANITY_PROJECT_ID: 'abc123', SANITY_DATASET: 'production' })).toEqual({ kind: 'seed' });
    expect(chooseSource(['--snapshot'], { SANITY_PROJECT_ID: 'abc123' })).toEqual({ kind: 'seed' });
  });

  it('refuses a "PDF" that does not start with %PDF- or is larger than the Workers limit', () => {
    expect(() => checkPdf(new TextEncoder().encode('%PDF-1.7\n…'), 'asrs.pdf')).not.toThrow();
    expect(() => checkPdf(new TextEncoder().encode('<!doctype html>'), 'asrs.pdf')).toThrow(/asrs\.pdf.*not a PDF/);
    const tooLarge = new Uint8Array(pdfMaxBytes + 1);
    tooLarge.set(new TextEncoder().encode('%PDF-'));
    expect(() => checkPdf(tooLarge, 'aq.pdf')).toThrow(/aq\.pdf.*25 MiB/);
  });

  it('maps live documents: slugs become ids, file references become their assets, system fields go', () => {
    const { documents, files } = asLive(readSeed());
    const content = parseContent(toContentInput(documents, files));

    expect(content.kwestionariusze.kwestionariusze[0]?.identyfikator).toBe('asrs');
    expect(content.kwestionariusze.kwestionariusze[0]?.plikPdf).toEqual({ url: files[0]?.url, mimeType: 'application/pdf', size: 1234 });
    expect(JSON.stringify(content)).not.toMatch(/"_rev"|"_updatedAt"|"_id"/);

    expect(() => parseContent(toContentInput(documents, files.slice(1)))).toThrow(/kwestionariusze.*plikPdf.*required but missing/);
  });

  it('refuses a questionnaire whose id would overwrite the scoring cards', () => {
    const documents = readSeed().map((d) =>
      d._id === 'kwestionariusze'
        ? JSON.parse(JSON.stringify(d).replace('"current":"asrs"', '"current":"punktacja"'))
        : d,
    );
    // The content check refuses it, as the Studio does, before any PDF is written.
    expect(() => parseContent(toContentInput(documents))).toThrow(/identyfikator.*"punktacja".*scoring cards/);
  });

  it('writes the content with source "snapshot" and the 11 PDFs when run by Node with --snapshot', () => {
    const out = tempDir();
    const jsonFile = path.join(out, 'content.generated.json');
    const pdfDir = path.join(out, 'materialy');
    const coverDir = path.join(out, 'okladki');
    const stale = path.join(pdfDir, 'kwestionariusze.pdf');
    mkdirSync(pdfDir, { recursive: true });
    writeFileSync(stale, '%PDF-old');
    const script = pathToFileURL(path.join(root, 'scripts', 'content.ts')).href;
    const code = `const m = await import(${JSON.stringify(script)}); await m.run({ argv: ['--snapshot'], env: { SANITY_PROJECT_ID: 'x' }, jsonFile: ${JSON.stringify(jsonFile)}, pdfDir: ${JSON.stringify(pdfDir)}, coverDir: ${JSON.stringify(coverDir)} });`;
    execFileSync(process.execPath, ['--input-type=module', '-e', code], { cwd: root, stdio: 'pipe' });

    const written = JSON.parse(readFileSync(jsonFile, 'utf8')) as { source: string; kwestionariusze: { kartyPunktacji: { url: string } } };
    expect(written.source).toBe('snapshot');
    expect(written.kwestionariusze.kartyPunktacji.url).toBe('/materialy/punktacja.pdf');
    expect(existsSync(stale)).toBe(false);
    const pdfs = readdirSync(pdfDir).sort();
    expect(pdfs).toEqual(['aq.pdf', 'asrs.pdf', 'bsl-23.pdf', 'dudit.pdf', 'itq.pdf', 'lsas.pdf', 'mdq.pdf', 'oci.pdf', 'pgsi.pdf', 'phq-9.pdf', 'punktacja.pdf']);
    for (const name of pdfs) expect(readFileSync(path.join(pdfDir, name)).subarray(0, 5).toString('latin1'), name).toBe('%PDF-');
  });
});
