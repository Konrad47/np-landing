'use client';

import NumberFlow, { continuous, useCanAnimate } from '@number-flow/react';
import { useInView } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import styles from './stats.module.css';

const countingDelay = 300;
const countingTime = 2300;
// The old curve, 1 - (1 - t)², written as a cubic one.
const timing = { duration: countingTime, easing: 'cubic-bezier(.333, .667, .667, 1)' };
const format = { useGrouping: false } as const;
const plugins = [continuous];

/** Digits moving from 1 to `final` over the final number, which keeps the width and is what screen readers get. */
function Counting({ final }: { final: number }) {
  const [phase, setPhase] = useState<'waiting' | 'moving' | 'done'>('waiting');
  useEffect(() => {
    const timer = setTimeout(() => setPhase('moving'), countingDelay);
    return () => clearTimeout(timer);
  }, []);
  if (phase === 'done') return final;
  return (
    <span className={styles.count}>
      <span className={styles.final}>{final}</span>
      <span className={styles.digits} aria-hidden="true">
        <NumberFlow
          value={phase === 'waiting' ? 1 : final}
          locales="pl"
          format={format}
          plugins={plugins}
          transformTiming={timing}
          onAnimationsFinish={() => setPhase('done')}
        />
      </span>
    </span>
  );
}

/** One figure. With `number`, that number stands after the text and is counted up to. */
export type StatItem = { label: string; text: string; number?: number };

/** One figure: it runs when a quarter of it is in view and is ready to run again once it has left the view completely. */
function Stat({ label, text, number }: StatItem) {
  const item = useRef<HTMLDivElement>(null);
  const quarterInView = useInView(item, { amount: 0.25 });
  const inView = useInView(item);
  const canAnimate = useCanAnimate();
  const [running, setRunning] = useState(false);
  if (running && !inView) setRunning(false);
  if (!running && inView && quarterInView) setRunning(true);

  return (
    <div ref={item} className={running ? `${styles.item} ${styles.rising}` : styles.item}>
      <dt>{label}</dt>
      {number === undefined ? (
        <dd>{text}</dd>
      ) : (
        <dd className={styles.counted}>
          {running && canAnimate ? (
            <>
              {text} <Counting final={number} />
            </>
          ) : (
            `${text} ${number}`
          )}
        </dd>
      )}
    </div>
  );
}

/** The figures come from the server as props, with their tokens filled (`statItems` in content.ts). */
export function Stats({ items }: { items: readonly StatItem[] }) {
  return (
    <dl className={`wrap ${styles.stats}`} aria-label="Moje doświadczenie">
      {items.map((item) => (
        <Stat key={item.label} {...item} />
      ))}
    </dl>
  );
}
