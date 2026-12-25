'use client';

import { animate } from 'motion/react';
import { useEffect } from 'react';

type Running = { stop: () => void };

/**
 * The `<details>` lists (Jak pomagam, O mnie, FAQ) slide open and shut instead of jumping: a click on
 * a `<summary>` is taken over and the `<details>` height is animated between its closed and open
 * size, with motion. The markup stays native, so without JavaScript, in print, with find-in-page and
 * with reduced motion the lists open and close as plain `<details>` do. No style is left behind.
 */
export function Disclosures() {
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const running = new Map<HTMLDetailsElement, Running>();

    const settle = (details: HTMLDetailsElement) => {
      running.delete(details);
      details.style.removeProperty('height');
      details.style.removeProperty('overflow');
    };

    const onClick = (event: MouseEvent) => {
      if (reduced.matches || !(event.target instanceof Element)) return;
      const summary = event.target.closest('summary');
      const details = summary?.parentElement;
      if (!summary || !(details instanceof HTMLDetailsElement) || details.firstElementChild !== summary) return;
      event.preventDefault();

      // A click during a slide turns it around from where it is.
      const from = details.getBoundingClientRect().height;
      running.get(details)?.stop();
      const closing = details.open && details.dataset.closing !== 'true';
      details.style.overflow = 'hidden';

      let to: number;
      if (closing) {
        details.dataset.closing = 'true';
        // The closed height: the summary and the details' own top and bottom borders.
        const style = getComputedStyle(details);
        to = summary.getBoundingClientRect().height + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
      } else {
        delete details.dataset.closing;
        details.open = true;
        details.style.removeProperty('height');
        to = details.getBoundingClientRect().height;
      }

      const animation = animate(details, { height: [`${from}px`, `${to}px`] }, { duration: 0.32, ease: [0.22, 1, 0.36, 1] });
      running.set(details, animation);
      animation.then(
        () => {
          if (running.get(details) !== animation) return;
          if (closing) {
            details.open = false;
            delete details.dataset.closing;
          }
          settle(details);
        },
        () => undefined,
      );
    };

    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('click', onClick);
      running.forEach((animation, details) => {
        animation.stop();
        settle(details);
      });
    };
  }, []);
  return null;
}
