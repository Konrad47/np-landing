'use client';

import { useScroll } from 'motion/react';
import { useEffect, useRef } from 'react';
import styles from './wave.module.css';

type WaveProps = {
  /**
   * Without `edge` the wave lies inside a dark block, along its bottom. With it, the wave continues
   * a coloured section above or below its box; the section needs `position: relative` and `--fill`.
   */
  edge?: 'upper' | 'lower';
  /** Swaps left and right. */
  mirrored?: boolean;
};

const staticShape = 'M0 22C250 67 513 50 747 30S1193-7 1440 25V60H0Z';
const clamp = (n: number) => Math.max(0, Math.min(1, n));

/** The old main.js formula. `t` is the top of the wave's box in window heights: 0 at the top edge, 1 at the bottom. */
export function wavePath(t: number): string {
  const x = 440 * (clamp(t) - 0.5);
  const amplitude = 22 + 15 * Math.sin(t * Math.PI);
  return `M0 24 C${270 + x} ${30 + amplitude * 1.45} ${500 + x} ${30 + amplitude * 0.58} ${760 + x} 30 S${1230 + x} ${30 - amplitude} 1440 24 V60 H0Z`;
}

/** Outside this range the old script left the wave as it was. */
export const waveRange = { min: -0.25, max: 1.2 } as const;

export function Wave({ edge, mirrored }: WaveProps) {
  const classes = [styles.wave, edge && styles.edge, edge && styles[edge], mirrored && styles.mirrored];
  const svg = useRef<SVGSVGElement>(null);
  const path = useRef<SVGPathElement>(null);
  const { scrollY } = useScroll();

  // The path is drawn only in the browser and only without reduced motion; the static shape stays in the HTML.
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    const draw = () => {
      frame = 0;
      if (!svg.current || !path.current) return;
      const t = svg.current.getBoundingClientRect().top / innerHeight;
      if (t < waveRange.min || t > waveRange.max) return;
      path.current.setAttribute('d', wavePath(t));
    };
    const queue = () => {
      if (!reduced.matches && !frame) frame = requestAnimationFrame(draw);
    };
    const refresh = () => {
      if (reduced.matches) {
        cancelAnimationFrame(frame);
        frame = 0;
        path.current?.setAttribute('d', staticShape);
      } else {
        queue();
      }
    };
    const stopScroll = scrollY.on('change', queue);
    const watcher = new ResizeObserver(queue);
    watcher.observe(document.body);
    reduced.addEventListener('change', refresh);
    window.addEventListener('resize', queue);
    refresh();
    return () => {
      cancelAnimationFrame(frame);
      stopScroll();
      watcher.disconnect();
      reduced.removeEventListener('change', refresh);
      window.removeEventListener('resize', queue);
    };
  }, [scrollY]);

  return (
    <svg ref={svg} className={classes.filter(Boolean).join(' ')} aria-hidden="true" viewBox="0 0 1440 60" preserveAspectRatio="none">
      <path ref={path} d={staticShape} />
    </svg>
  );
}
