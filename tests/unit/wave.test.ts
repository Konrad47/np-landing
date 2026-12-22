import { describe, expect, it } from 'vitest';
import { wavePath, waveRange } from '@/components/wave';

// The formula of the old public/main.js, lines 85-96, written out as it stood there.
function oldPath(t: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(1, n));
  const x = 440 * (clamp(t) - 0.5);
  const amplitude = 22 + 15 * Math.sin(t * Math.PI);
  return `M0 24 C${270 + x} ${30 + amplitude * 1.45} ${500 + x} ${30 + amplitude * 0.58} ${760 + x} 30 S${1230 + x} ${30 - amplitude} 1440 24 V60 H0Z`;
}

describe('the wave path', () => {
  it('equals the old formula at positions from just above the window to just below it', () => {
    for (const t of [-0.25, -0.1, 0, 0.13, 0.5, 0.77, 1, 1.2]) {
      expect(wavePath(t)).toBe(oldPath(t));
    }
  });

  it('moves with the position, and the end points stay put', () => {
    expect(wavePath(0.2)).not.toBe(wavePath(0.8));
    for (const t of [0, 0.4, 1]) {
      expect(wavePath(t)).toMatch(/^M0 24 C.* 1440 24 V60 H0Z$/);
    }
  });

  it('is drawn only between a quarter of a window above and a fifth below, as the old script did', () => {
    expect(waveRange).toEqual({ min: -0.25, max: 1.2 });
  });
});
