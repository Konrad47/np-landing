'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { allTopics } from '@/content/shared';
import styles from './scale-catalogue.module.css';

/** One questionnaire on /dla-pacjenta. */
export type Scale = {
  id: string;
  name: string;
  title: string;
  topic: string;
  scope: string;
  description: string;
  authors: string;
  /** What the PDF holds. */
  pdf: string;
  /** Where the PDF is served. */
  href: string;
  /** Questions kept on other sites. */
  links: { text: string; href: string }[];
};

const noSubscription = () => () => {};

/**
 * The filters, the count and the cards. The delivered HTML holds every card and no filter text:
 * the filters stay hidden, and the count stays empty, until the page runs in the browser.
 */
export function ScaleCatalogue({ scales, topics }: { scales: Scale[]; topics: string[] }) {
  // False in the delivered HTML and while hydrating, true afterwards.
  const live = useSyncExternalStore(noSubscription, () => true, () => false);
  const [topic, setTopic] = useState(allTopics);
  const visible = scales.filter((scale) => topic === allTopics || scale.topic === topic);

  // A link to a hidden card shows every card again and goes to it.
  useEffect(() => {
    const onHashChange = () => {
      const target = document.getElementById(location.hash.slice(1));
      if (!target?.hidden || !scales.some((scale) => scale.id === target.id)) return;
      flushSync(() => setTopic(allTopics));
      target.scrollIntoView();
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [scales]);

  return (
    <>
      <div className={styles.filters} role="group" aria-label="Filtruj według tematu" hidden={!live}>
        {topics.map((name) => (
          <button key={name} type="button" className={styles.filter} aria-pressed={name === topic} onClick={() => setTopic(name)}>
            {name}
          </button>
        ))}
      </div>
      <p className={styles.total} aria-live="polite">
        {live ? `Widoczne skale — ${visible.length} z ${scales.length}` : ''}
      </p>
      <div className={styles.grid}>
        {scales.map((scale) => (
          <article key={scale.id} id={scale.id} className={styles.card} data-reveal hidden={!visible.includes(scale)}>
            <p className={`eyebrow ${styles.name}`}>{scale.name}</p>
            <h3>{scale.title}</h3>
            <p className={styles.scope}>{scale.scope}</p>
            <p>{scale.description}</p>
            <small>{scale.authors}</small>
            <div className={styles.links}>
              {scale.links.map((link) => (
                <a key={link.href} href={link.href} aria-label={`${scale.name} – ${link.text}`} rel="noopener noreferrer" target="_blank">
                  {link.text}
                </a>
              ))}
              <a download href={scale.href} aria-label={`${scale.name} – ${scale.pdf} PDF`}>
                {scale.pdf} (PDF)
              </a>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
