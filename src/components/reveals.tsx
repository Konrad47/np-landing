'use client';

import { animate, inView } from 'motion/react';
import { useEffect } from 'react';

/**
 * Blocks marked `data-reveal` rise in once, 22 px and 760 ms, when they come into view from below.
 * Left alone: blocks already in view when watching starts, blocks that arrive with their top edge
 * above the window, blocks holding the focus, and everything with reduced motion. No starting style is
 * written into the HTML, so the delivered text is never hidden.
 */
export function Reveals() {
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) return;
    const running = new Set<{ stop: () => void }>();
    const stops: Array<() => void> = [];
    const onReducedChange = () => {
      if (reduced.matches) running.forEach((animation) => animation.stop());
    };
    reduced.addEventListener('change', onReducedChange);

    for (const block of document.querySelectorAll<HTMLElement>('[data-reveal]')) {
      const box = block.getBoundingClientRect();
      if (box.top < innerHeight && box.bottom > 0) continue;
      const stop = inView(block, (element, entry) => {
        stop();
        if (!(element instanceof HTMLElement)) return;
        if (reduced.matches || entry.boundingClientRect.top < 0 || element.contains(document.activeElement)) return;
        const animation = animate(
          element,
          { opacity: [0, 1], transform: ['translateY(22px)', 'translateY(0)'] },
          { duration: 0.76, ease: [0.22, 1, 0.36, 1] },
        );
        running.add(animation);
        // Leave no inline style behind, so the block's own rules apply again.
        const finish = () => {
          running.delete(animation);
          element.style.removeProperty('opacity');
          element.style.removeProperty('transform');
        };
        animation.then(finish, finish);
      });
      stops.push(stop);
    }
    return () => {
      stops.forEach((stop) => stop());
      running.forEach((animation) => animation.stop());
      reduced.removeEventListener('change', onReducedChange);
    };
  }, []);
  return null;
}
