import { useId, type MouseEvent } from 'react';
import { bookingPageHref } from './booking-link.ts';
import { typeLabel, type ConsultationType } from './consultation-types.ts';
import styles from './calendar.module.css';

type TypePickerProps = {
  /** The Cal.com user, from the booking link. */
  user: string;
  types: ConsultationType[];
  /** The slug of the type whose link is marked and whose description shows. */
  chosen?: string;
  /** Given by the calendar: a plain click then chooses the type instead of opening its Cal.com page. */
  onChoose?: (slug: string) => void;
};

/**
 * One link per consultation type. It has no 'use client' of its own: the fallback card renders it on
 * the server without `onChoose`, and the calendar, a client module, imports it and passes the handler.
 */
export function TypePicker({ user, types, chosen, onChoose }: TypePickerProps) {
  const labelId = useId();
  const description = types.find((type) => type.slug === chosen)?.description;

  function choose(event: MouseEvent, slug: string) {
    // A modified or non-primary click still opens the Cal.com page, in a new tab or window.
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onChoose?.(slug);
  }

  return (
    <div className={styles.types}>
      <span id={labelId} className={styles.label}>
        Rodzaj konsultacji
      </span>
      <div role="group" aria-labelledby={labelId} className={styles.typelist}>
        {types.map(({ slug, title, minutes, price }) => (
          <a
            key={slug}
            className={styles.type}
            href={bookingPageHref({ user, event: slug })}
            aria-current={slug === chosen ? 'true' : undefined}
            onClick={onChoose ? (event) => choose(event, slug) : undefined}
          >
            <strong>{title}</strong>
            <span>{typeLabel({ minutes, price })}</span>
          </a>
        ))}
      </div>
      {description && <p className={styles.tdesc}>{description}</p>}
    </div>
  );
}
