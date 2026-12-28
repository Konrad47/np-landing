'use client';

import { useId, useLayoutEffect, useRef, type ReactNode, type Ref } from 'react';
import { Icon } from '@/components/icon';
import { slotsOf, type CalendarState } from './calendar-state.ts';
import { addMonths, dayLabel, hourLabel, monthDays, monthName, monthTitle, shortDayLabel } from './dates.ts';
import styles from './calendar.module.css';

const weekdays = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'];

type CalendarProps = {
  state: CalendarState;
  /** Placeholder days and disabled month buttons until the shown month's hours are known. */
  loading: boolean;
  canPrev: boolean;
  canNext: boolean;
  onDay: (date: string) => void;
  onHour: (start: string) => void;
  onPrev: () => void;
  onNext: () => void;
  /** The Cal.com page opened on the hour that starts at `start`. */
  slotHref: (start: string) => string;
  termsHref: string;
  /** Drawn first inside the card, above the month: the consultation types of a profile link. */
  header?: ReactNode;
  /** The card, so the client entry can tell whether the focus is inside it. */
  ref?: Ref<HTMLDivElement>;
};

/**
 * The month of free hours: days, then the hours of the pressed day, then the chosen hour and its link.
 * It only draws the state it is given; the client entry fetches and holds it.
 */
export function Calendar({ state, loading, canPrev, canNext, onDay, onHour, onPrev, onNext, slotHref, termsHref, header, ref }: CalendarProps) {
  const hoursLabelId = useId();
  // The last control in the card that had the focus, to tell whether a refresh removed it.
  const focused = useRef<HTMLElement | null>(null);
  const notice = useRef<HTMLParagraphElement>(null);

  // The chosen hour was booked meanwhile: its pill and "Zarezerwuj" are gone, so if the focus was on
  // one of them, it moves to the line that says so instead of falling back to the page.
  useLayoutEffect(() => {
    if (state.notice !== 'taken') return;
    const lost = !document.activeElement || document.activeElement === document.body;
    if (lost && focused.current && !focused.current.isConnected) notice.current?.focus();
  }, [state.notice]);

  const { leadingBlanks, days } = monthDays(state.shown);
  const slots = loading ? null : slotsOf(state, state.shown);
  const hours = slots && state.day ? (slots[state.day] ?? []) : [];

  return (
    <div
      ref={ref}
      className={`card ${styles.calendar}`}
      role="group"
      aria-label="Kalendarz wolnych terminów"
      aria-busy={loading || undefined}
      onFocus={(event) => {
        focused.current = event.target;
      }}
      onBlur={(event) => {
        // Focus that moved to another element outside the card. A removed control keeps its place here.
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) focused.current = null;
      }}
    >
      {header}
      <div className={`controls ${styles.controls}`}>
        <button type="button" aria-label="Poprzedni miesiąc" disabled={!canPrev} onClick={onPrev}>
          <Icon name="down" />
        </button>
        <h3 aria-live="polite">{monthTitle(state.shown)}</h3>
        <button type="button" aria-label="Następny miesiąc" disabled={!canNext} onClick={onNext}>
          <Icon name="down" />
        </button>
      </div>

      <div aria-hidden="true" className={styles.week}>
        {weekdays.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      <div className={loading ? `${styles.days} ${styles.loading}` : styles.days}>
        {Array.from({ length: leadingBlanks }, (_, index) => (
          <span key={`blank-${index}`} />
        ))}
        {days.map((date) => {
          const free = Boolean(slots?.[date]?.length);
          return (
            <button
              key={date}
              type="button"
              aria-label={dayLabel(date)}
              className={free ? styles.free : undefined}
              disabled={!free}
              aria-pressed={free ? date === state.day : undefined}
              onClick={() => onDay(date)}
            >
              {Number(date.slice(8))}
            </button>
          );
        })}
      </div>

      <div className={styles.below}>
        {loading ? (
          <p role="status" className={styles.status}>
            Sprawdzam wolne terminy…
          </p>
        ) : hours.length > 0 && state.day ? (
          <>
            <p id={hoursLabelId} className={styles.label}>
              Wolne godziny · {shortDayLabel(state.day)}
            </p>
            <div role="group" aria-labelledby={hoursLabelId} className={styles.pills}>
              {hours.map((start) => (
                <button key={start} type="button" aria-pressed={start === state.slot} onClick={() => onHour(start)}>
                  {hourLabel(start)}
                </button>
              ))}
            </div>
          </>
        ) : (
          <p role="status" className={styles.status}>
            Brak wolnych godzin w tym miesiącu.{' '}
            {canNext ? (
              <>
                <button type="button" className={styles.textButton} onClick={onNext}>
                  Zobacz {monthName(addMonths(state.shown, 1))}
                </button>{' '}
                albo <a href="#kontakt">zadzwoń lub napisz</a>.
              </>
            ) : (
              <>
                <a href="#kontakt">Zadzwoń lub napisz</a>.
              </>
            )}
          </p>
        )}
        {state.notice === 'taken' && (
          <p ref={notice} role="status" tabIndex={-1} className={styles.status}>
            Ta godzina została właśnie zarezerwowana. Wybierz inną.
          </p>
        )}
      </div>

      {state.slot && state.day && (
        <div className={styles.choice}>
          <span>
            <span className={styles.label}>Wybrany termin</span>
            <strong>
              {dayLabel(state.day)}, {hourLabel(state.slot)}
            </strong>
          </span>
          <a className="button" href={slotHref(state.slot)}>
            Zarezerwuj
            <Icon name="arrow" />
          </a>
        </div>
      )}

      <small className={styles.note}>
        Godziny według czasu w Polsce. Przed płatnością przeczytaj <a href={termsHref}>regulamin</a> — zasady odwołania i zwrotu.
      </small>
    </div>
  );
}
