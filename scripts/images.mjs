// Resizes the original photos into WebP files at build time (sharp).
// Writes public/img/foto/*.webp, public/udostepnianie.jpg and src/lib/photos.generated.json.
// File names contain a hash of the source and the settings, so they can be cached for a year.
// Files that already exist are skipped, so a second run writes nothing.
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fotoDir = path.join(root, 'public', 'img', 'foto');
const listFile = path.join(root, 'src', 'lib', 'photos.generated.json');
const shareFile = path.join(root, 'public', 'udostepnianie.jpg');

const QUALITY = 80;
const photos = [
  { name: 'gory', source: 'gory.webp', widths: [960, 1280, 1600, 1935] },
  { name: 'gory-pion', source: 'gory-pion.webp', widths: [480, 640, 828, 941] },
  { name: 'latarnia', source: 'latarnia.webp', widths: [384, 640, 860] },
  { name: 'natalia-pisarek', source: 'natalia-pisarek.png', widths: [529] },
];

const exists = (file) => stat(file).then(() => true, () => false);
const hashOf = (...parts) => createHash('sha256').update(parts.join('|')).digest('hex').slice(0, 10);

let written = 0;
const list = {};
const keep = new Set();

await mkdir(fotoDir, { recursive: true });

for (const photo of photos) {
  const sourcePath = path.join(root, 'assets', 'photos', photo.source);
  const bytes = await readFile(sourcePath);
  const meta = await sharp(bytes).metadata();
  const isWebp = meta.format === 'webp';
  list[photo.name] = [];
  for (const width of photo.widths) {
    if (width > meta.width) throw new Error(`${photo.name}: ${width} px is wider than the original (${meta.width} px).`);
    // A full-width WebP is a byte copy, so it loses nothing.
    const copy = isWebp && width === meta.width;
    const hash = hashOf(createHash('sha256').update(bytes).digest('hex'), copy ? 'copy' : `webp-q${QUALITY}`, width);
    const fileName = `${photo.name}-${width}-${hash}.webp`;
    const target = path.join(fotoDir, fileName);
    keep.add(fileName);
    if (!(await exists(target))) {
      if (copy) await copyFile(sourcePath, target);
      else await sharp(bytes).resize({ width }).webp({ quality: QUALITY, effort: 6 }).toFile(target);
      written += 1;
    }
    const size = (await stat(target)).size;
    if (size > bytes.length) throw new Error(`${fileName} (${size} bytes) is larger than its original (${bytes.length} bytes).`);
    if (photo.name === 'natalia-pisarek' && size >= 40 * 1024) throw new Error(`${fileName} must stay under 40 KB, is ${size} bytes.`);
    list[photo.name].push({ width, file: `/img/foto/${fileName}` });
  }
}

// Generated files that no longer belong to the list (an old hash) are removed.
for (const name of await readdir(fotoDir)) {
  if (!keep.has(name)) await unlink(path.join(fotoDir, name));
}

// Sharing picture: 1200 x 630, cropped from the right side of the mountain photo so both climbers show.
const mountains = await readFile(path.join(root, 'assets', 'photos', 'gory.webp'));
const mountainMeta = await sharp(mountains).metadata();
const cropWidth = Math.round((mountainMeta.height * 1200) / 630);
const share = await sharp(mountains)
  .extract({ left: mountainMeta.width - cropWidth, top: 0, width: cropWidth, height: mountainMeta.height })
  .resize(1200, 630)
  .jpeg({ quality: 85, mozjpeg: true })
  .toBuffer();
const shareSame = (await exists(shareFile)) && (await readFile(shareFile)).equals(share);
if (!shareSame) {
  await writeFile(shareFile, share);
  written += 1;
}

const json = `${JSON.stringify(list, null, 2)}\n`;
const jsonSame = (await exists(listFile)) && (await readFile(listFile, 'utf8')) === json;
if (!jsonSame) {
  await writeFile(listFile, json);
  written += 1;
}

console.log(written === 0 ? 'images: up to date' : `images: wrote ${written} file(s)`);
