import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { collections, contentTypes, documents, documentTypes, groupTitles, imageMimeTypes, publishType, switchProblems, webhookTypes } from '@/content/model';

// The Studio (studio/) builds its schema and its list from src/content/model.ts. Root tests cannot
// load the Studio itself (its packages live in studio/node_modules, which CI does not install), so
// they check the model it reads and the Studio's files as text.

const studio = join(process.cwd(), 'studio');
const read = (path: string) => readFileSync(join(studio, path), 'utf8');

/** The Studio order the spec gives: the home sections in page order (the booking calendar beside Terminy), the pages, then shared data. */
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
  ['kalendarzRezerwacji', 'sekcje'],
  ['kontakt', 'sekcje'],
  ['dlaPacjenta', 'strony'],
  ['artykulyStrona', 'strony'],
  ['prywatnosc', 'strony'],
  ['regulamin', 'strony'],
  ['strona404', 'strony'],
  ['daneKontaktowe', 'dane'],
  ['opinie', 'dane'],
  ['kwestionariusze', 'dane'],
  ['pytaniaFaq', 'dane'],
  ['ustawieniaSeo', 'dane'],
] as const;

/** Every type Natalia edits, in Studio order: what the publish pane lists as changed. */
const editedTypes =
  '"powitanie", "cytat", "oMnie", "liczby", "jakPomagam", "diagnozaAdhd", "opinieNaglowek", "faqNaglowek", "terminy", "kalendarzRezerwacji", "kontakt", ' +
  '"dlaPacjenta", "artykulyStrona", "prywatnosc", "regulamin", "strona404", "daneKontaktowe", "opinie", "kwestionariusze", "pytaniaFaq", "ustawieniaSeo", ' +
  '"artykul", "tematArtykulu"';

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

  it('lists every edited type for the publish pane, and only the publish document for the webhook', () => {
    expect(contentTypes.map((t) => `"${t}"`).join(', ')).toBe(editedTypes);
    expect(webhookTypes).toEqual(['publikacjaStrony']);
    expect(contentTypes).not.toContain(publishType);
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

describe('the booking switches in the Studio', () => {
  const schema = read('schemas/index.ts');
  const fieldsOf = (type: string) => documents.find((d) => d.type === type)?.fields ?? [];

  it('makes each on/off switch a required Sanity boolean that starts off, shown as a switch', () => {
    const switches = documents.flatMap((d) => d.fields.filter((f) => f.kind === 'przelacznik').map((f) => `${d.type}.${f.name}`));
    expect(switches).toEqual(['kalendarzRezerwacji.wlaczony', 'regulamin.wlaczony']);
    expect(schema).toMatch(/case 'przelacznik':\s*return defineField\(\{\s*\.\.\.base,\s*type: 'boolean',\s*initialValue: false,\s*options: \{ layout: 'switch' \},\s*validation: \(rule\) => \[\s*rule\.required\(\)/);
    expect(fieldsOf('kalendarzRezerwacji').map((f) => [f.name, f.title, f.kind])).toEqual([
      ['wlaczony', 'Kalendarz na stronie', 'przelacznik'],
      ['linkDoRezerwacji', 'Link do rezerwacji', 'adres'],
      ['prywatnosc', 'Polityka prywatności – część o rezerwacji', 'dokument'],
    ]);
    expect(fieldsOf('regulamin').map((f) => [f.name, f.title, f.kind])).toEqual([
      ['wlaczony', 'Regulamin na stronie', 'przelacznik'],
      ['tytul', 'Tytuł', 'tekst'],
      ['seoTytul', 'Tytuł dla wyszukiwarek', 'tekst'],
      ['tresc', 'Treść', 'tresc'],
    ]);
    expect(fieldsOf('daneKontaktowe').at(-1)).toMatchObject({ name: 'daneFirmy', title: 'Dane firmy', kind: 'obiekt', optional: true });
  });

  it('accepts the profile link and refuses a bad one with the message naming both forms', () => {
    // The Studio's rule is not exported (the schema needs the Studio's packages): it is pinned to
    // parseBookingLink and switchProblems, which are then called as the rule calls them.
    expect(schema).toMatch(/const bookingLinkRule = [\s\S]{0,160}parseBookingLink\(value\)\) return true;\s*return switchProblems\(/);
    const typed = (link: string) => switchProblems({ kalendarzOn: false, link, regulaminOn: false, firmDetails: false }).map((p) => p.message);
    expect(typed('https://cal.com/natalia-pisarek-ilocws')).toEqual([]);
    expect(typed('https://cal.com/natalia-pisarek-ilocws?x=1')).toEqual(['Link do rezerwacji musi mieć postać https://cal.com/nazwa-uzytkownika (profil) albo https://cal.com/nazwa-uzytkownika/nazwa-konsultacji, bez niczego po nazwie.']);
  });

  it('checks the chain with the build’s own function, reading the three published documents', () => {
    expect(schema).toMatch(/\bswitchProblems\(/);
    expect(schema).toMatch(/\bparseBookingLink\(/);
    expect(schema).toContain('*[_id in ["kalendarzRezerwacji", "regulamin", "daneKontaktowe"]]{_id, wlaczony, linkDoRezerwacji, daneFirmy}');
    for (const path of ['kalendarzRezerwacji.wlaczony', 'regulamin.wlaczony', 'daneKontaktowe.daneFirmy', 'kalendarzRezerwacji.linkDoRezerwacji']) {
      expect(schema, path).toContain(`'${path}'`);
    }
  });
});

describe('the articles in the Studio', () => {
  const schema = read('schemas/index.ts');
  const structure = read('structure.ts');
  const field = (type: string, name: string) => collections.find((c) => c.type === type)?.fields.find((f) => f.name === name);

  it('lists the articles and their topics between the pages and the data', () => {
    const items = structure.slice(structure.indexOf('.items([', structure.indexOf("id('tresci')")));
    expect(items).toMatch(
      /title\(groupTitles\.sekcje\)[\s\S]*inGroup\('strony'\),\s*S\.divider\(\),\s*articlesItem\(S\),\s*topicsItem\(S, context\),\s*S\.divider\(\),\s*\.\.\.inGroup\('dane'\)/,
    );
    expect(documents.filter((d) => d.group === 'strony').map((d) => d.title)).toContain('Artykuły – strona');
    expect(structure).toMatch(/documentTypeList\('artykul'\)[\s\S]*?defaultOrdering\(\[\{ field: 'data', direction: 'desc' \}\]\)/);
    expect(structure).toMatch(/orderableDocumentListDeskItem\(\{\s*type: 'tematArtykulu',\s*title: 'Tematy artykułów'/);
    expect(structure).toContain('Te tematy są przyciskami filtrów na stronie Artykuły, w tej kolejności.');
    expect(structure).toContain('Temat, którego używa artykuł, nie da się usunąć. Najpierw zdejmij go z artykułów. Zmiana nazwy zmienia ją wszędzie.');
  });

  it('makes the address from the title and keeps it unique across articles', () => {
    expect(field('artykul', 'adres')).toMatchObject({ kind: 'id', from: 'tytul' });
    // A document's address keeps Sanity's own uniqueness check; only list items switch it off.
    expect(schema).toMatch(/documentAddress\s*\?\s*\{ source: field\.from, slugify \}/);
    expect(schema.match(/isUnique:/g)).toHaveLength(1);
  });

  it('holds the topics as strong references and ranks them for dragging', () => {
    expect(schema).toMatch(/type: 'reference', to: \[\{ type: 'tematArtykulu' \}\]/);
    expect(schema).not.toMatch(/weak:/);
    expect(schema).toMatch(/\.min\(1\)\.unique\(\)/);
    expect(schema).toMatch(/orderRankField\(\{ type: 'tematArtykulu' \}\)/);
  });

  it('refuses a topic the build reads as missing: one not published, or one made from the field', () => {
    // The build reads published documents only, so a draft-only topic fails every Deploy.
    expect(schema).toMatch(/to: \[\{ type: 'tematArtykulu' \}\], options: \{ disableNew: true \}/);
    expect(schema).toMatch(/rule\.custom\(publishedTopicsRule\)/);
    expect(schema).toContain('nie jest jeszcze opublikowany. Najpierw opublikuj temat.');
  });

  it('refuses a topic name another topic has, compared as the build compares it', () => {
    expect(field('tematArtykulu', 'nazwa')).toMatchObject({ kind: 'tekst' });
    // The build trims a text and then compares names exactly (collectionProblems).
    expect(schema).toMatch(/path === 'tematArtykulu\.nazwa' \? \[rule\.custom\(uniqueTopicNameRule\)\]/);
    expect(schema).toMatch(/\.trim\(\) === name/);
    expect(schema).toContain('Temat o tej nazwie już istnieje.');
  });

  it('accepts only the cover formats the build can resize', () => {
    expect(imageMimeTypes.join(',')).toBe('image/jpeg,image/png,image/webp');
    expect(schema).toMatch(/accept: imageMimeTypes\.join\(','\)/);
    expect(schema).toMatch(/\{mimeType\}[\s\S]*?checkImageAsset\(asset\)/);
    expect(schema).toMatch(/rule\.custom\(imageRule\)/);
  });
});

describe('the publish button in the Studio', () => {
  const structure = read('structure.ts');
  const pane = read('publish-pane.tsx');
  const schema = read('schemas/index.ts');

  it('puts the pane first in the list, before a divider and the home page sections', () => {
    const items = structure.slice(structure.indexOf('.items([', structure.indexOf("id('tresci')")));
    expect(items).toMatch(/^\.items\(\[\s*publishItem\(S\),\s*S\.divider\(\),\s*S\.listItem\(\)\s*\.id\('sekcje'\)/);
    expect(structure).toContain("const publishTitle = 'Opublikuj zmiany na stronie';");
    expect(structure).toMatch(/S\.component\(PublishPane\)/);
  });

  it('makes the publish document a singleton with no actions, written only by the pane', () => {
    expect(structure).toMatch(/\[\.\.\.documentTypes, publishType\]\.map/);
    expect(structure).toMatch(/if \(schemaType === publishType\) return \[\];/);
    expect(schema).toMatch(/name: publishType,[\s\S]*?name: 'ostatniaPublikacja'[\s\S]*?readOnly: true/);
    expect(schema).toMatch(/schemaTypes = \[\.\.\.fixedTypes, \.\.\.collectionSchemas, publishSchema\]/);
  });

  it('publishes the publish document by its published id, and lists changes and drafts of the edited types', () => {
    expect(pane).toMatch(/createOrReplace\(\{ _id: publishType, _type: publishType, ostatniaPublikacja: new Date\(\)\.toISOString\(\) \}\)/);
    // Drafts are seen only in the raw perspective.
    expect(pane).toMatch(/withConfig\(\{ perspective: 'raw' \}\)/);
    expect(pane).toMatch(/types: contentTypes/);
    expect(pane).toContain('!(_id in path("drafts.**")) && _updatedAt > $since');
    expect(pane).toContain('_id in path("drafts.**")');
    expect(pane).toContain('text="Opublikuj zmiany na stronie"');
  });
});
