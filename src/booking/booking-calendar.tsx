'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useSyncExternalStore, type ReactNode } from 'react';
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
import type { MonthKey } from './slots.ts';

type BookingCalendarProps = {
  /** The Cal.com user and event, from the booking link. */
  user: string;
  event: string;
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
 */
export function BookingCalendar({ user, event, fallback, termsHref }: BookingCalendarProps) {
  // False in the delivered HTML and while hydrating, true afterwards.
  const live = useSyncExternalStore(noSubscription, () => true, () => false);
  const [state, dispatch] = useReducer(apply, undefined, () => initialState(new Date()));
  const source = useMemo(() => calcomSource({ user, event }), [user, event]);
  const requests = useRef(new Set<AbortController>());
  const latest = useRef(state);
  const card = useRef<HTMLDivElement>(null);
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
    [source],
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
    />
  );
}
