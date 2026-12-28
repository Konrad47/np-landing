'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import { slotHref } from './booking-link.ts';
import { Calendar } from './calendar.tsx';
import {
  canNext,
  canPrev,
  dayPressed,
  hourPressed,
  initialState,
  isFailed,
  isLoading,
  loadMonths,
  loadStarted,
  monthsLoaded,
  monthsToFetch,
  next,
  prev,
  refreshMonths,
  refreshStarted,
  type CalendarState,
  type LoadResults,
} from './calendar-state.ts';
import { calcomSource } from './calcom.ts';
import type { ConsultationType } from './consultation-types.ts';
import type { MonthKey } from './slots.ts';
import { TypePicker } from './type-picker.tsx';

type BookingCalendarProps = {
  /** The Cal.com user, from the booking link. */
  user: string;
  /** The consultation of a one-event link; absent for a profile link. */
  event?: string;
  /** The profile's public consultation types, in Cal.com's order; empty for a one-event link. */
  types: ConsultationType[];
  /** The card with the booking link, phone and e-mail, already rendered on the server. */
  fallback: ReactNode;
  termsHref: string;
};

const noSubscription = () => () => {};

/** Every change to the calendar is one of the pure transitions of calendar-state.ts. */
const apply = (state: CalendarState, change: (state: CalendarState) => CalendarState) => change(state);

/**
 * The calendar of free hours. The delivered HTML holds the fallback card; once the page runs in the
 * browser, the calendar takes its place and asks Cal.com for the shown month and the next. Any failed
 * request brings the card back, and the next return to the tab tries again.
 *
 * With a profile link, the consultation types sit above the month and the first is chosen. Choosing
 * another starts a fresh calendar of its own hours: the old one goes, with its requests and its choice.
 */
export function BookingCalendar({ user, event, types, fallback, termsHref }: BookingCalendarProps) {
  const [chosen, setChosen] = useState(types[0]?.slug);
  const slug = event ?? chosen;
  const card = useRef<HTMLDivElement>(null);
  // Set when a switch replaces the card while the focus is inside it.
  const keepFocus = useRef(false);

  // The new card has new links: the focus moves to the chosen one instead of falling to the page.
  useLayoutEffect(() => {
    if (!keepFocus.current) return;
    keepFocus.current = false;
    card.current?.querySelector<HTMLElement>('a[aria-current="true"]')?.focus();
  }, [slug]);

  if (!slug) return fallback;

  function choose(next: string) {
    if (next === slug) return;
    keepFocus.current = Boolean(card.current?.contains(document.activeElement));
    setChosen(next);
  }

  return (
    <TypeCalendar
      key={slug}
      user={user}
      event={slug}
      header={types.length > 0 ? <TypePicker user={user} types={types} chosen={slug} onChoose={choose} /> : undefined}
      card={card}
      fallback={fallback}
      termsHref={termsHref}
    />
  );
}

type TypeCalendarProps = {
  user: string;
  event: string;
  header: ReactNode;
  /** The card, held by the caller so it can find the chosen link after a switch. */
  card: RefObject<HTMLDivElement | null>;
  fallback: ReactNode;
  termsHref: string;
};

/** The calendar of one consultation type, from its first request to its last. */
function TypeCalendar({ user, event, header, card, fallback, termsHref }: TypeCalendarProps) {
  // False in the delivered HTML and while hydrating, true afterwards.
  const live = useSyncExternalStore(noSubscription, () => true, () => false);
  const [state, dispatch] = useReducer(apply, undefined, () => initialState(new Date()));
  const source = useMemo(() => calcomSource({ user, event }), [user, event]);
  const requests = useRef(new Set<AbortController>());
  const latest = useRef(state);
  // The column the calendar stood in, when a failure took it away while it held the focus.
  const refocus = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    latest.current = state;
  });

  const load = useCallback(
    (months: MonthKey[]) => {
      const controller = new AbortController();
      requests.current.add(controller);
      void loadMonths(source, months, controller.signal).then((results: LoadResults) => {
        requests.current.delete(controller);
        // Unmounted, or replaced by a newer refresh.
        if (controller.signal.aborted) return;
        if (Object.values(results).includes('failed') && card.current?.contains(document.activeElement)) {
          refocus.current = card.current.parentElement;
        }
        dispatch((current) => monthsLoaded(current, results));
      });
    },
    [source, card],
  );

  const abortAll = useCallback(() => {
    for (const controller of requests.current) controller.abort();
    requests.current.clear();
  }, []);

  // The shown month and the next, when neither is held nor being fetched: on mount, and after paging.
  const toFetch = monthsToFetch(state).join(',');
  useEffect(() => {
    if (!toFetch) return;
    const months = toFetch.split(',');
    dispatch((current) => loadStarted(current, months));
    load(months);
  }, [toFetch, load]);

  // Back on the tab: the hours may have changed, and so may the month.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      abortAll();
      const now = new Date();
      const months = refreshMonths(refreshStarted(latest.current, now));
      dispatch((current) => loadStarted(refreshStarted(current, now), months));
      load(months);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [abortAll, load]);

  useEffect(() => abortAll, [abortAll]);

  const failed = isFailed(state);
  // The fallback card is back: if the calendar held the focus, its booking link takes it.
  useLayoutEffect(() => {
    if (!failed) return;
    refocus.current?.querySelector<HTMLElement>('a.button')?.focus();
    refocus.current = null;
  }, [failed]);

  if (!live || failed) return fallback;
  return (
    <Calendar
      ref={card}
      state={state}
      loading={isLoading(state)}
      canPrev={canPrev(state)}
      canNext={canNext(state)}
      onDay={(date) => dispatch((current) => dayPressed(current, date))}
      onHour={(start) => dispatch((current) => hourPressed(current, start))}
      onPrev={() => dispatch(prev)}
      onNext={() => dispatch(next)}
      slotHref={(start) => slotHref({ user, event }, start)}
      termsHref={termsHref}
      header={header}
    />
  );
}
