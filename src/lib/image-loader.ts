import photos from './photos.generated.json';

export type PhotoFile = { width: number; file: string };
export type PhotoList = Record<string, PhotoFile[]>;

/** The photo name is the last part of `src`, without folder or extension: `/img/foto/gory` -> `gory`. */
function photoName(src: string): string {
  const last = src.split('/').pop() ?? src;
  return last.replace(/\.[a-z0-9]+$/i, '');
}

/** The smallest file that is at least `width` wide, or the largest one. */
export function pickPhotoFile(list: PhotoList, src: string, width: number): string {
  const files = list[photoName(src)];
  if (!files || files.length === 0) throw new Error(`No generated file for photo "${src}".`);
  const sorted = [...files].sort((a, b) => a.width - b.width);
  const chosen = sorted.find((f) => f.width >= width) ?? sorted[sorted.length - 1];
  if (!chosen) throw new Error(`No generated file for photo "${src}".`);
  return chosen.file;
}

// Photos are resized at build time by scripts/images.mjs; nothing is resized on Cloudflare.
export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  return pickPhotoFile(photos as PhotoList, src, width);
}
