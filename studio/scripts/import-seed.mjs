// Loads today's content (assets/content/seed.ndjson and its PDFs) into the Sanity dataset
// `production`. Run once at setup, from studio/, after
// `npx sanity login` and with SANITY_STUDIO_PROJECT_ID set (docs/sanity.md, step 2). The import
// uses the CLI login, so no write token is needed.
//
// It imports with --missing: a document whose id is already in the dataset is left as it is, so
// running the script again never overwrites what Natalia has published.
//
// The seed names its PDFs relative to itself (`file@file://./materialy/asrs.pdf`), which the
// import tool cannot read, so the script imports a copy whose file addresses are absolute.

import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dataset = 'production';
const seed = fileURLToPath(new URL('../../assets/content/seed.ndjson', import.meta.url));
const sanity = fileURLToPath(new URL('../node_modules/sanity/bin/sanity', import.meta.url));

if (!process.env.SANITY_STUDIO_PROJECT_ID) {
  console.error('Set SANITY_STUDIO_PROJECT_ID to the project id first (docs/sanity.md, step 2).');
  process.exit(1);
}

/** `file@file://./materialy/asrs.pdf` → `file@file:///C:/…/assets/content/materialy/asrs.pdf`. */
function absoluteAssets(value) {
  if (Array.isArray(value)) return value.map(absoluteAssets);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => {
      if (key !== '_sanityAsset' || typeof entry !== 'string') return [key, absoluteAssets(entry)];
      const [, kind, path] = /^(\w+)@file:\/\/(\..*)$/.exec(entry) ?? [];
      return [key, kind ? `${kind}@${pathToFileURL(resolve(dirname(seed), path)).href}` : entry];
    }),
  );
}

const lines = readFileSync(seed, 'utf8')
  .split('\n')
  .filter((line) => line.trim() !== '')
  .map((line) => JSON.stringify(absoluteAssets(JSON.parse(line))));

const folder = mkdtempSync(join(tmpdir(), 'sanity-seed-'));
const copy = join(folder, 'seed.ndjson');
writeFileSync(copy, `${lines.join('\n')}\n`);

try {
  const run = spawnSync(process.execPath, [sanity, 'dataset', 'import', copy, dataset, '--missing'], { stdio: 'inherit' });
  process.exitCode = run.status ?? 1;
} finally {
  rmSync(folder, { recursive: true, force: true });
}
