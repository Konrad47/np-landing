import { describe, expect, it } from 'vitest';
import config from '../../next.config.ts';
import { pickPhotoFile, type PhotoList } from '@/lib/image-loader';
import generated from '@/lib/photos.generated.json';

const list: PhotoList = {
  demo: [
    { width: 400, file: '/img/foto/demo-400.webp' },
    { width: 100, file: '/img/foto/demo-100.webp' },
    { width: 200, file: '/img/foto/demo-200.webp' },
  ],
};

describe('image loader', () => {
  it('picks the smallest file that is wide enough, or the largest', () => {
    expect(pickPhotoFile(list, '/img/foto/demo', 1)).toBe('/img/foto/demo-100.webp');
    expect(pickPhotoFile(list, '/img/foto/demo', 150)).toBe('/img/foto/demo-200.webp');
    expect(pickPhotoFile(list, 'demo', 400)).toBe('/img/foto/demo-400.webp');
    expect(pickPhotoFile(list, 'demo.webp', 5000)).toBe('/img/foto/demo-400.webp');
    expect(() => pickPhotoFile(list, 'other', 100)).toThrow(/No generated file/);
  });

  it('has deviceSizes equal to the widths in the generated list and no imageSizes', () => {
    const widths = [...new Set(Object.values(generated as PhotoList).flatMap((files) => files.map((f) => f.width)))].sort((a, b) => a - b);
    expect(widths.length).toBeGreaterThan(0);
    expect(config.images?.deviceSizes).toEqual(widths);
    expect(config.images?.imageSizes).toEqual([]);
  });
});
