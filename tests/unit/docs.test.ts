import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { webhookTypes } from '@/content/model';

// The guides under docs/ and the Studio's files must match the code: the webhook filter names the
// model's webhook types, the editing guide has its Artykuły section, .env.example never sets a
// SANITY_* value, and no token is written into the repository.

const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), 'utf8');

/** Every file under a folder. Installed packages, build output and Sanity's dev files are skipped before descending. */
const filesUnder = (folder: string): string[] =>
  readdirSync(join(root, folder), { withFileTypes: true }).flatMap((entry) => {
    const path = `${folder}/${entry.name}`;
    if (entry.isDirectory()) return ['node_modules', 'dist', '.sanity'].includes(entry.name) ? [] : filesUnder(path);
    return [path];
  });

describe('the guides', () => {
  it('gives the webhook filter exactly the model’s webhook types', () => {
    const filter = read('docs/sanity.md').match(/_type in \[([^\]]*)\]/);
    expect(filter, 'docs/sanity.md holds a `_type in [...]` filter').not.toBeNull();
    expect(filter?.[1]).toBe(webhookTypes.map((type) => `"${type}"`).join(', '));
  });

  it('has an Artykuły section in the editing guide', () => {
    expect(read('docs/edycja-tresci.md')).toMatch(/^## Artykuły$/m);
  });

  it('sets no value for SANITY_* in .env.example, and says what they are for', () => {
    const lines = read('.env.example').split('\n');
    const assignments = lines.filter((line) => /^\s*SANITY_[A-Z_]+\s*=\s*\S/.test(line));
    expect(assignments).toEqual([]);
    expect(lines.some((line) => /^#.*SANITY_PROJECT_ID/.test(line))).toBe(true);
  });

  it('gives the steps for switching the booking calendar on in the hand-over guide', () => {
    const guide = read('docs/hand-over.md');
    expect(guide).toMatch(/^## 7\. To switch the booking calendar on\r?$/m);
    expect(guide).not.toContain('Open questions for the calendar');
    expect(guide).toContain('Access-Control-Request-Headers: cal-api-version');
    expect(guide).toContain('npm run test:e2e:booking');
  });

  it('explains the calendar and the terms in the editing guide, and points there from the legal texts', () => {
    const guide = read('docs/edycja-tresci.md');
    expect(guide).toMatch(/^## Kalendarz rezerwacji i regulamin\r?$/m);
    expect(guide).toMatch(/^## Artykuły\r?$/m);
    const legal = guide.split(/^## Tekst prawny\r?$/m)[1]?.split(/^## /m)[0];
    expect(legal).toContain('Kalendarz rezerwacji i regulamin');
  });

  it('quotes the link message of the model in the editing guide, and no longer the old one', () => {
    const message = read('src/content/model.ts').match(/'(Link do rezerwacji musi mieć[^']*)'/)?.[1];
    expect(message, 'src/content/model.ts holds the link message').toBeDefined();
    const guide = read('docs/edycja-tresci.md');
    expect(guide).toContain(message);
    expect(guide).not.toContain(
      'Link do rezerwacji musi mieć postać https://cal.com/nazwa-uzytkownika/nazwa-konsultacji, bez niczego po nazwie konsultacji.',
    );
  });

  it('names the consultation types read from Cal.com and their fixture, and both link forms in the README', () => {
    const guide = read('docs/hand-over.md');
    expect(guide).toContain('/v2/event-types');
    expect(guide).toContain('tests/fixtures/booking-types.json');
    const readme = read('README.md');
    expect(readme).toMatch(/https:\/\/cal\.com\/nazwa-uzytkownika(?![\w/-])/);
    expect(readme).toContain('https://cal.com/nazwa-uzytkownika/nazwa-konsultacji');
    expect(readme).toContain('tests/fixtures/booking-types.json');
  });

  it('keeps every token pattern out of docs/ and studio/', () => {
    const files = [...filesUnder('docs'), ...filesUnder('studio')];
    expect(files.length).toBeGreaterThan(3);
    for (const path of files) {
      expect(read(path), path).not.toMatch(/github_pat_|ghp_/);
    }
  });
});
