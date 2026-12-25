'use client';

import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { allTopics } from '@/content/shared';
import filterStyles from '@/patient/scale-catalogue.module.css';
import styles from './article-card.module.css';

type ArticleCatalogueProps = {
  /** The topics some article uses, in Natalia's order. */
  readonly topics: readonly string[];
  /** The cards, newest first, already rendered on the server. */
  readonly items: readonly { id: string; topics: readonly string[]; card: ReactNode }[];
};

const noSubscription = () => () => {};

/**
 * The topic filter, the count and the cards of /artykuly. Several topics can be on at once, and a card
 * shows when it has any of them. As on /dla-pacjenta, the delivered HTML holds every card, and the
 * buttons stay hidden and the count empty until the page runs in the browser.
 */
export function ArticleCatalogue({ topics, items }: ArticleCatalogueProps) {
  // False in the delivered HTML and while hydrating, true afterwards.
  const live = useSyncExternalStore(noSubscription, () => true, () => false);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const isVisible = (item: ArticleCatalogueProps['items'][number]) => chosen.size === 0 || item.topics.some((topic) => chosen.has(topic));

  const toggle = (name: string) =>
    setChosen((old) => {
      const next = new Set(old);
      if (!next.delete(name)) next.add(name);
      return next;
    });

  return (
    <>
      <div className={filterStyles.filters} role="group" aria-label="Filtruj według tematu" hidden={!live}>
        <button type="button" className={filterStyles.filter} aria-pressed={chosen.size === 0} onClick={() => setChosen(new Set())}>
          {allTopics}
        </button>
        {topics.map((name) => (
          <button key={name} type="button" className={filterStyles.filter} aria-pressed={chosen.has(name)} onClick={() => toggle(name)}>
            {name}
          </button>
        ))}
      </div>
      <p className={filterStyles.total} aria-live="polite">
        {live ? `Widoczne artykuły — ${items.filter(isVisible).length} z ${items.length}` : ''}
      </p>
      <div className={styles.grid}>
        {items.map((item) => (
          <div key={item.id} className={styles.cell} hidden={!isVisible(item)}>
            {item.card}
          </div>
        ))}
      </div>
    </>
  );
}
