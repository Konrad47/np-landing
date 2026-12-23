import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { documents, documentTypes, groupTitles } from '@/content/model';

// The Studio (studio/) builds its schema and its list from src/content/model.ts. Root tests cannot
// load the Studio itself (its packages live in studio/node_modules, which CI does not install), so
// they check the model it reads and the Studio's files as text.

const studio = join(process.cwd(), 'studio');
const read = (path: string) => readFileSync(join(studio, path), 'utf8');

/** The Studio order the spec gives: the 10 home sections in page order, the pages, then shared data. */
const studioOrder = [
  ['powitanie', 'sekcje'],
  ['cytat', 'sekcje'],
  ['oMnie', 'sekcje'],
  ['liczby', 'sekcje'],
  ['jakPomagam', 'sekcje'],
  ['diagnozaAdhd', 'sekcje'],
  ['opinieNaglowek', 'sekcje'],
  ['faqNaglowek', 'sekcje'],
  ['terminy', 'sekcje'],
  ['kontakt', 'sekcje'],
  ['dlaPacjenta', 'strony'],
  ['prywatnosc', 'strony'],
  ['strona404', 'strony'],
  ['daneKontaktowe', 'dane'],
  ['opinie', 'dane'],
  ['kwestionariusze', 'dane'],
  ['pytaniaFaq', 'dane'],
  ['ustawieniaSeo', 'dane'],
] as const;

/** The `_type` list that docs/sanity.md copies into the webhook filter. */
const webhookTypes =
  '"powitanie", "cytat", "oMnie", "liczby", "jakPomagam", "diagnozaAdhd", "opinieNaglowek", "faqNaglowek", "terminy", "kontakt", ' +
  '"dlaPacjenta", "prywatnosc", "strona404", "daneKontaktowe", "opinie", "kwestionariusze", "pytaniaFaq", "ustawieniaSeo"';

describe('the model the Studio reads', () => {
  it('orders and groups the documents as the Studio shows them', () => {
    expect(documents.map((d) => [d.type, d.group])).toEqual(studioOrder);
    expect(groupTitles.sekcje).toBe('Strona główna – sekcje');
    expect(documents.find((d) => d.type === 'kwestionariusze')?.fields.map((f) => f.title)).toEqual(['Kwestionariusze', 'Karty punktacji (PDF)']);
  });

  it('makes every document a fixed one, opened by an id equal to its type', () => {
    expect(new Set(documentTypes).size).toBe(documentTypes.length);
    for (const type of documentTypes) expect(type).toMatch(/^[a-z][a-zA-Z0-9]*$/);
    // The Studio takes both its schema types and its list from the model, never from a copy.
    expect(read('schemas/index.ts')).toMatch(/from '\.\.\/\.\.\/src\/content\/model\.ts'/);
    expect(read('structure.ts')).toMatch(/from '\.\.\/src\/content\/model\.ts'/);
    expect(read('structure.ts')).toMatch(/\.documentId\(/);
  });

  it('checks blank texts and reserved ids with the same model functions as the build', () => {
    const schema = read('schemas/index.ts');
    const build = readFileSync(join(process.cwd(), 'src', 'content', 'schema.ts'), 'utf8');
    for (const name of ['isBlankText', 'isBlankBlocks', 'isReservedId', 'checkTokens']) {
      expect(schema, name).toMatch(new RegExp(`\\b${name}\\(`));
      expect(build, name).toMatch(new RegExp(`\\b${name}\\(`));
    }
    // Every text field and every text list item runs the text rule, not only `required()`.
    expect(schema).not.toMatch(/tokenRule/);
    expect(schema.match(/rule\.custom\(textRule\(path\)\)/g)).toHaveLength(5);
    expect(schema).toMatch(/rule\.custom\(idRule\)/);
  });

  it('gives the webhook filter exactly the model’s document types', () => {
    expect(`_type in [${documentTypes.map((t) => `"${t}"`).join(', ')}]`).toBe(`_type in [${webhookTypes}]`);
  });

  it('keeps the project id and every token out of the Studio’s files', () => {
    expect(read('sanity.config.ts')).toMatch(/process\.env\.SANITY_STUDIO_PROJECT_ID/);
    expect(read('sanity.cli.ts')).toMatch(/process\.env\.SANITY_STUDIO_PROJECT_ID/);
    // The Studio's own files: installed packages, the build and the lock file are skipped.
    const sources = (folder: string): string[] =>
      readdirSync(join(studio, folder), { withFileTypes: true }).flatMap((entry) => {
        const path = folder ? `${folder}/${entry.name}` : entry.name;
        if (entry.isDirectory()) return ['node_modules', 'dist', '.sanity'].includes(entry.name) ? [] : sources(path);
        return /\.(ts|mjs|json)$/.test(entry.name) && entry.name !== 'package-lock.json' ? [path] : [];
      });
    const files = sources('');
    expect(files.length).toBeGreaterThan(4);
    for (const path of files) {
      const text = read(path);
      expect(text, path).not.toMatch(/projectId:\s*['"][a-z0-9]{8}['"]/);
      expect(text, path).not.toMatch(/\bsk[A-Za-z0-9]{40,}|github_pat_|ghp_/);
    }
  });
});
