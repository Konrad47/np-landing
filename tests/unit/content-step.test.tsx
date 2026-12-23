import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

// The whole content path, from a copy of the seed to the page: the real content step run by Node,
// its JSON given to the page in place of the committed seed's, and the page rendered from it.
// The committed seed is never changed: each test edits its own copy in a temporary folder.

const root = fileURLToPath(new URL('../../', import.meta.url));
const src = path.join(root, 'src');
const temporary: string[] = [];

afterEach(() => {
  vi.doUnmock('@/content/content.generated.json');
  vi.resetModules();
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/**
 * Runs `scripts/content.ts` on a copy of the seed changed by `edit`, writing into a temporary folder.
 * The copy's PDFs point at the committed ones, so nothing is copied but the seed itself.
 */
function runContentStep(edit: (seed: string) => string): { status: number; stderr: string; jsonFile: string; pdfDir: string } {
  const dir = mkdtempSync(path.join(tmpdir(), 'content-step-'));
  temporary.push(dir);
  const pdfs = path.join(root, 'assets', 'content', 'materialy').replaceAll('\\', '/');
  const original = readFileSync(path.join(root, 'assets', 'content', 'seed.ndjson'), 'utf8');
  const changed = edit(original);
  expect(changed, 'the edit changes the copy of the seed').not.toBe(original);
  const seedFile = path.join(dir, 'seed.ndjson');
  writeFileSync(seedFile, changed.replaceAll('file@file://./materialy/', `file@file://${pdfs}/`));
  const jsonFile = path.join(dir, 'content.generated.json');
  const pdfDir = path.join(dir, 'materialy');
  const script = pathToFileURL(path.join(root, 'scripts', 'content.ts')).href;
  const options = JSON.stringify({ argv: ['--snapshot'], env: {}, seedFile, jsonFile, pdfDir });
  const code = `const m = await import(${JSON.stringify(script)}); await m.run(${options});`;
  try {
    execFileSync(process.execPath, ['--input-type=module', '-e', code], { cwd: root, stdio: 'pipe' });
    return { status: 0, stderr: '', jsonFile, pdfDir };
  } catch (error) {
    const failed = error as { status: number; stderr: Buffer };
    return { status: failed.status, stderr: failed.stderr.toString(), jsonFile, pdfDir };
  }
}

describe('the content step on an edited copy of the seed', () => {
  it('shows a heading changed in the seed on the rendered home page', async () => {
    const step = runContentStep((seed) => seed.replace('"text":"u dorosłych"', '"text":"dla dorosłych i młodzieży"'));
    expect(step.status, step.stderr).toBe(0);

    const generated = JSON.parse(readFileSync(step.jsonFile, 'utf8')) as Record<string, unknown>;
    vi.resetModules();
    vi.doMock('@/content/content.generated.json', () => ({ default: generated }));
    const { default: HomePage } = await import('@/app/page');
    const html = renderToStaticMarkup(<HomePage />);

    expect(html).toMatch(/<h2[^>]*>Diagnoza ADHD <em>dla dorosłych i młodzieży<\/em><\/h2>/);
    expect(html).not.toContain('u dorosłych');
  });

  it('fails on a price of "abc", naming the document and the field, and writes nothing', () => {
    const step = runContentStep((seed) => seed.replace('"cena":1000', '"cena":"abc"'));

    expect(step.status).not.toBe(0);
    expect(step.stderr).toContain('document "diagnozaAdhd", field "cena" (Cena pakietu (zł)): must be a number');
    expect(existsSync(step.jsonFile)).toBe(false);
    expect(existsSync(step.pdfDir)).toBe(false);
  });
});

// ---- What the browser's JavaScript may reach ------------------------------------------------

const extensions = ['', '.ts', '.tsx', '.js', '.mjs', '.json', '/index.ts', '/index.tsx'];

function resolveImport(from: string, specifier: string): string | undefined {
  const base = specifier.startsWith('@/') ? path.join(src, specifier.slice(2)) : specifier.startsWith('.') ? path.resolve(path.dirname(from), specifier) : undefined;
  if (!base) return undefined;
  return extensions.map((extension) => base + extension).find((file) => existsSync(file) && statSync(file).isFile());
}

/** The value imports of a module: `import type` and `export type` are left out, as the compiler drops them. */
function valueImports(source: string): string[] {
  return [...source.matchAll(/^(?:import|export)\s+(?!type\b)(?:[^;'"]*?\bfrom\s+)?'([^']+)'/gm)].map((match) => match[1]!);
}

/**
 * Every module and package a module brings into its bundle. A `'use server'` module stops the walk:
 * a client component receives only a reference to its actions, never its code.
 */
function reachable(entry: string): { files: Set<string>; packages: Set<string> } {
  const files = new Set<string>();
  const packages = new Set<string>();
  const queue = [entry];
  while (queue.length > 0) {
    const file = queue.pop()!;
    if (files.has(file)) continue;
    files.add(file);
    if (!/\.(tsx?|m?js)$/.test(file)) continue;
    const source = readFileSync(file, 'utf8');
    if (file !== entry && /^\s*['"]use server['"]/.test(source)) continue;
    for (const specifier of valueImports(source)) {
      const resolved = resolveImport(file, specifier);
      if (resolved) queue.push(resolved);
      else if (!specifier.startsWith('.') && !specifier.startsWith('@/')) packages.add(specifier);
      else throw new Error(`${path.relative(root, file)}: cannot resolve ${specifier}`);
    }
  }
  return { files, packages };
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

describe('client components', () => {
  const loadsContent = ['content/content.ts', 'content/content.generated.json', 'components/rich-text.tsx'].map((file) => path.join(src, file));
  const serverOnlyPackages = ['@portabletext/react', '@sanity/client'];

  it('reach neither the content JSON nor @portabletext/react, directly or through another module', () => {
    const clients = sourceFiles(src).filter((file) => /^\s*['"]use client['"]/.test(readFileSync(file, 'utf8')));
    const names = clients.map((file) => path.relative(src, file).replaceAll('\\', '/'));
    expect(names).toEqual(expect.arrayContaining(['contact-form/contact-form.tsx', 'patient/scale-catalogue.tsx', 'sections/reviews.tsx', 'sections/stats.tsx']));

    for (const [index, client] of clients.entries()) {
      const { files, packages } = reachable(client);
      expect(loadsContent.filter((file) => files.has(file)), names[index]).toEqual([]);
      expect([...packages].filter((name) => serverOnlyPackages.some((server) => name === server || name.startsWith(`${server}/`))), names[index]).toEqual([]);
    }

    // The walk itself finds the content where a server module uses it.
    const page = reachable(path.join(src, 'app', 'page.tsx'));
    expect(loadsContent.every((file) => page.files.has(file))).toBe(true);
    expect(page.packages).toContain('@portabletext/react');
  });
});
