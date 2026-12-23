'use client';

import Fade from 'embla-carousel-fade';
import useEmblaCarousel from 'embla-carousel-react';
import { useCallback, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { Icon } from '@/components/icon';
import styles from './reviews.module.css';

const options: Parameters<typeof useEmblaCarousel>[0] = {
  loop: true,
  // Only a finger drags; the mouse selects text.
  watchDrag: (_carousel, event) => event.type === 'touchstart',
  breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } },
};
const plugins = [Fade()];

type ReviewsProps = {
  /** The heading's words, already rendered on the server. */
  heading: ReactNode;
  reviews: readonly { text: string; date: string; dateText: string }[];
  /** All reviews on ZnanyLekarz. */
  allReviewsHref: string;
};

/**
 * Reviews that fade in place. All lie in one row from the first paint, so the section has its final
 * height before scripts run. The others are hidden from screen readers only once the carousel works;
 * without JavaScript and in print the CSS lists all of them. The content comes from the server as props.
 */
export function Reviews({ heading, reviews, allReviewsHref }: ReviewsProps) {
  const [list, carousel] = useEmblaCarousel(options, plugins);
  const subscribe = useCallback(
    (onChange: () => void) => {
      carousel?.on('select', onChange);
      return () => {
        carousel?.off('select', onChange);
      };
    },
    [carousel],
  );
  const selected = useSyncExternalStore(
    subscribe,
    () => carousel?.selectedScrollSnap(),
    () => undefined,
  );

  // Embla uses `duration` for the buttons only and always fades after a swipe. Starting again on the
  // chosen review ends that fade at once.
  useEffect(() => {
    if (!carousel) return;
    const endFade = () => {
      if (carousel.internalEngine().options.duration === 0) carousel.reInit();
    };
    carousel.on('pointerUp', endFade);
    return () => {
      carousel.off('pointerUp', endFade);
    };
  }, [carousel]);

  return (
    <section className={`section ${styles.reviews}`} id="opinie" aria-labelledby="opinie-title">
      <div className={`wrap ${styles.wrap}`} data-reveal>
        <h2 className={styles.heading} id="opinie-title">
          {heading}
        </h2>
        <div ref={list} className={styles.list} aria-live="polite">
          <div className={styles.row}>
            {reviews.map(({ text, date, dateText }, index) => (
              <figure key={date + text} className={styles.slide} aria-hidden={selected === undefined ? undefined : index !== selected}>
                <blockquote className={styles.quote}>{text}</blockquote>
                <figcaption className={styles.caption}>
                  <span className={styles.stars} role="img" aria-label="5 na 5 gwiazdek">
                    ★★★★★
                  </span>{' '}
                  <time dateTime={date}>{dateText}</time>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
        <div className={`controls ${styles.controls}`}>
          <button type="button" aria-label="Poprzednia opinia" onClick={() => carousel?.scrollPrev()}>
            <Icon name="down" />
          </button>
          <button type="button" aria-label="Następna opinia" onClick={() => carousel?.scrollNext()}>
            <Icon name="down" />
          </button>
        </div>
        <a className={`text-link ${styles.link}`} href={allReviewsHref} rel="noreferrer">
          Wszystkie opinie na ZnanyLekarz <Icon name="arrow" />
        </a>
      </div>
    </section>
  );
}
