import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { optionalSwitches, switchPatches } from '@/content/model';

// The one-time script (studio/scripts/set-switches.ts) fills every optional switch missing from the
// live data. It runs only by hand, through `sanity exec`, so the tests check the pure step it applies
// and read the script and its npm script as text.

const studio = join(process.cwd(), 'studio');
const read = (path: string) => readFileSync(join(studio, path), 'utf8');

describe('the patches of the one-time switch script', () => {
  it('lists every optional switch with the value it counts as while missing', () => {
    expect(optionalSwitches()).toEqual([
      { document: 'cytat', field: 'wlaczony', whenMissing: true },
      { document: 'oMnie', field: 'wlaczony', whenMissing: true },
      { document: 'jakPomagam', field: 'wlaczony', whenMissing: true },
      { document: 'diagnozaAdhd', field: 'wlaczony', whenMissing: true },
      { document: 'opinieNaglowek', field: 'wlaczony', whenMissing: true },
      { document: 'faqNaglowek', field: 'wlaczony', whenMissing: true },
      { document: 'terminy', field: 'wlaczony', whenMissing: true },
      { document: 'kontakt', field: 'formularzWlaczony', whenMissing: false },
      { document: 'dlaPacjenta', field: 'wlaczony', whenMissing: true },
      { document: 'artykulyStrona', field: 'wlaczony', whenMissing: true },
      { document: 'artykulyStrona', field: 'zajawkaWlaczona', whenMissing: true },
    ]);
  });

  it('makes one setIfMissing per document: the form switch off, every other switch on', () => {
    const patches = switchPatches();
    expect(patches).toEqual([
      { id: 'cytat', setIfMissing: { wlaczony: true } },
      { id: 'oMnie', setIfMissing: { wlaczony: true } },
      { id: 'jakPomagam', setIfMissing: { wlaczony: true } },
      { id: 'diagnozaAdhd', setIfMissing: { wlaczony: true } },
      { id: 'opinieNaglowek', setIfMissing: { wlaczony: true } },
      { id: 'faqNaglowek', setIfMissing: { wlaczony: true } },
      { id: 'terminy', setIfMissing: { wlaczony: true } },
      { id: 'kontakt', setIfMissing: { formularzWlaczony: false } },
      { id: 'dlaPacjenta', setIfMissing: { wlaczony: true } },
      { id: 'artykulyStrona', setIfMissing: { wlaczony: true, zajawkaWlaczona: true } },
    ]);
    expect(new Set(patches.map((p) => p.id)).size).toBe(patches.length);
    // The required switches of the booking chain are never filled in by the script.
    expect(patches.map((p) => p.id)).not.toContain('kalendarzRezerwacji');
    expect(patches.map((p) => p.id)).not.toContain('regulamin');
  });

  it('builds the patches from the switches it is given', () => {
    expect(switchPatches([{ document: 'kontakt', field: 'formularzWlaczony', whenMissing: false }])).toEqual([{ id: 'kontakt', setIfMissing: { formularzWlaczony: false } }]);
    expect(switchPatches([])).toEqual([]);
  });

  it('applies the model’s patches with setIfMissing only, through the CLI login, published and draft', () => {
    const script = read('scripts/set-switches.ts');
    expect(JSON.parse(read('package.json')).scripts['set-switches']).toBe('sanity exec scripts/set-switches.ts --with-user-token');
    // The pure step comes from the model, imported as the Studio schema imports it; the script adds no patch of its own.
    expect(script).toMatch(/import \{[^}]*\bswitchPatches\b[^}]*\} from '\.\.\/\.\.\/src\/content\/model\.ts'/);
    expect(script).toMatch(/\bswitchPatches\(\)/);
    expect(script).toMatch(/from 'sanity\/cli'/);
    expect(script).toMatch(/\.setIfMissing\(/);
    expect(script).toMatch(/drafts\./);
    expect(script).not.toMatch(/\.(set|unset|createOrReplace|delete|create)\(/);
    expect(script).not.toMatch(/token:/);
  });
});
