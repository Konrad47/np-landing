import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { documentTypes } from '@/content/model';

// The guides under docs/ and the Studio's files must match the code: the webhook filter names the
// model's document types, .env.example never sets a SANITY_* value, and no token is written into
// the repository.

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
  it('gives the webhook filter exactly the model’s document types', () => {
    const filter = read('docs/sanity.md').match(/_type in \[([^\]]*)\]/);
    expect(filter, 'docs/sanity.md holds a `_type in [...]` filter').not.toBeNull();
    expect(filter?.[1]).toBe(documentTypes.map((type) => `"${type}"`).join(', '));
  });

  it('sets no value for SANITY_* in .env.example, and says what they are for', () => {
    const lines = read('.env.example').split('\n');
    const assignments = lines.filter((line) => /^\s*SANITY_[A-Z_]+\s*=\s*\S/.test(line));
    expect(assignments).toEqual([]);
    expect(lines.some((line) => /^#.*SANITY_PROJECT_ID/.test(line))).toBe(true);
  });

  it('keeps every token pattern out of docs/ and studio/', () => {
    const files = [...filesUnder('docs'), ...filesUnder('studio')];
    expect(files.length).toBeGreaterThan(3);
    for (const path of files) {
      expect(read(path), path).not.toMatch(/github_pat_|ghp_/);
    }
  });
});
