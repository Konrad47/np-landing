import { describe, expect, it } from 'vitest';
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
} from '@/booking/calendar-state';
import { fakeSlotSource } from '../fakes/slot-source';

// Instants, not local times, so the machine's time zone does not matter. Today is 25 December 2026.
const christmas = new Date('2026-12-25T12:00:00Z');
const never = () => new AbortController().signal;

// Starts in UTC; Warsaw is UTC+1 in winter.
const dec28 = { '2026-12-28': ['2026-12-28T09:00:00.000Z'] };
const january = {
  '2027-01-07': ['2027-01-07T08:00:00.000Z', '2027-01-07T09:00:00.000Z'],
  '2027-01-12': ['2027-01-12T13:00:00.000Z'],
};
const february = { '2027-02-03': ['2027-02-03T10:00:00.000Z'] };

/** The first load, from the months the state asks for to their arrival. */
function opened(results: LoadResults, now = christmas): CalendarState {
  const start = initialState(now);
  return monthsLoaded(loadStarted(start, monthsToFetch(start)), results);
}

describe('calendar state', () => {
  it('opens on the first month with a free hour, else on the current month empty', () => {
    const start = initialState(christmas);
    expect(start.today).toEqual({ month: '2026-12', date: '2026-12-25' });
    expect(monthsToFetch(start)).toEqual(['2026-12', '2027-01']);

    // Nothing is chosen until both months are known.
    const half = monthsLoaded(loadStarted(start, monthsToFetch(start)), { '2026-12': dec28 });
    expect(isLoading(half)).toBe(true);
    expect(half.day).toBeNull();
    expect(monthsToFetch(half)).toEqual([]);

    expect(opened({ '2026-12': dec28, '2027-01': january }).shown).toBe('2026-12');
    const nextMonth = opened({ '2026-12': {}, '2027-01': january });
    expect(nextMonth.shown).toBe('2027-01');
    expect(isLoading(nextMonth)).toBe(false);

    const empty = opened({ '2026-12': {}, '2027-01': {} });
    expect(empty).toMatchObject({ shown: '2026-12', day: null, slot: null, notice: null });
    expect(isLoading(empty)).toBe(false);
  });

  it('presses the earliest free day with no hour, and pressing a day or an hour clears the notice', () => {
    const state = opened({ '2026-12': {}, '2027-01': january });
    expect(state).toMatchObject({ day: '2027-01-07', slot: null, notice: null });

    const hour = hourPressed(state, '2027-01-07T09:00:00.000Z');
    expect(hour).toMatchObject({ day: '2027-01-07', slot: '2027-01-07T09:00:00.000Z' });

    const day = dayPressed({ ...hour, notice: 'taken' }, '2027-01-12');
    expect(day).toMatchObject({ day: '2027-01-12', slot: null, notice: null });
    expect(hourPressed({ ...day, notice: 'taken' }, '2027-01-12T13:00:00.000Z')).toMatchObject({
      slot: '2027-01-12T13:00:00.000Z',
      notice: null,
    });

    // A day without hours and an hour that is not on the pressed day are not choices.
    expect(dayPressed(day, '2027-01-08')).toBe(day);
    expect(hourPressed(day, '2027-01-07T08:00:00.000Z')).toBe(day);
  });

  it('pages only back to the current month and forward to a month with hours, loading the one after', () => {
    const start = initialState(christmas);
    const loading = loadStarted(start, monthsToFetch(start));
    expect(canPrev(loading)).toBe(false);
    expect(canNext(loading)).toBe(false);

    const december = opened({ '2026-12': dec28, '2027-01': january });
    expect(canPrev(december)).toBe(false);
    expect(prev(december)).toBe(december);
    expect(canNext(december)).toBe(true);

    // Paging forward to M+1 shows its hours at once and asks for M+2; "next" waits for it.
    const jan = next(december);
    expect(jan).toMatchObject({ shown: '2027-01', day: '2027-01-07', slot: null });
    expect(monthsToFetch(jan)).toEqual(['2027-02']);
    const janLoading = loadStarted(jan, ['2027-02']);
    expect(monthsToFetch(janLoading)).toEqual([]);
    expect(isLoading(janLoading)).toBe(false);
    expect(canPrev(janLoading)).toBe(true);
    expect(canNext(janLoading)).toBe(false);

    const withFebruary = monthsLoaded(janLoading, { '2027-02': february });
    expect(canNext(withFebruary)).toBe(true);
    expect(canNext(monthsLoaded(janLoading, { '2027-02': {} }))).toBe(false);
    expect(prev(withFebruary)).toMatchObject({ shown: '2026-12', day: '2026-12-28', slot: null });

    // Back to a month a refresh dropped: placeholders, and both buttons wait for its hours.
    const march = refreshStarted(monthsLoaded(next(withFebruary), { '2027-03': {} }), christmas);
    const back = loadStarted(prev(march), monthsToFetch(prev(march)));
    expect(back.shown).toBe('2027-01');
    expect(back.months['2027-01']).toBe('loading');
    expect(isLoading(back)).toBe(true);
    expect(canPrev(back)).toBe(false);
    expect(canNext(back)).toBe(false);

    // An empty next month cannot be paged to.
    const emptyNext = opened({ '2026-12': dec28, '2027-01': {} });
    expect(canNext(emptyNext)).toBe(false);
    expect(next(emptyNext)).toBe(emptyNext);
  });

  it('clears a chosen hour that a refresh no longer offers, keeping the old hours until the new arrive', () => {
    const shown = monthsLoaded(opened({ '2026-12': {}, '2027-01': january }), { '2027-02': february });
    const chosen = hourPressed(shown, '2027-01-07T09:00:00.000Z');
    const refreshing = refreshStarted(chosen, christmas);
    expect(Object.keys(refreshing.months).sort()).toEqual(['2027-01', '2027-02']);
    expect(refreshMonths(refreshing)).toEqual(['2027-01', '2027-02']);
    // The old hours stay on screen: no loading state, the choice is kept.
    const fetching = loadStarted(refreshing, refreshMonths(refreshing));
    expect(fetching.months['2027-01']).toEqual(january);
    expect(isLoading(fetching)).toBe(false);
    expect(fetching.slot).toBe('2027-01-07T09:00:00.000Z');

    // The other hour of the same day is still free: only the hour goes.
    const taken = monthsLoaded(refreshing, {
      '2027-01': { ...january, '2027-01-07': ['2027-01-07T08:00:00.000Z'] },
      '2027-02': february,
    });
    expect(taken).toMatchObject({ day: '2027-01-07', slot: null, notice: 'taken' });

    // The whole day is gone: the earliest free day is pressed again.
    const dayGone = monthsLoaded(refreshing, { '2027-01': { '2027-01-12': january['2027-01-12'] }, '2027-02': {} });
    expect(dayGone).toMatchObject({ day: '2027-01-12', slot: null, notice: 'taken' });

    // A refresh that still offers the hour changes nothing the visitor chose.
    const kept = monthsLoaded(refreshing, { '2027-01': january, '2027-02': {} });
    expect(kept).toMatchObject({ day: '2027-01-07', slot: '2027-01-07T09:00:00.000Z', notice: null });
  });

  it('moves today and the shown month forward when a refresh finds a new month', () => {
    const december = opened({ '2026-12': dec28, '2027-01': january });
    const later = refreshStarted(december, new Date('2027-01-02T12:00:00Z'));
    expect(later.today).toEqual({ month: '2027-01', date: '2027-01-02' });
    expect(later).toMatchObject({ shown: '2027-01', day: '2027-01-07', slot: null });
    // December is dropped; January and February are fetched.
    expect(Object.keys(later.months)).toEqual(['2027-01']);
    expect(refreshMonths(later)).toEqual(['2027-01', '2027-02']);
    expect(monthsToFetch(later)).toEqual(['2027-02']);
    expect(canPrev(monthsLoaded(later, { '2027-01': january, '2027-02': february }))).toBe(false);

    // A month already ahead of the new current month stays shown.
    const february2 = monthsLoaded(next(monthsLoaded(next(december), { '2027-02': february })), { '2027-03': {} });
    expect(february2.shown).toBe('2027-02');
    const ahead = refreshStarted(february2, new Date('2027-01-02T12:00:00Z'));
    expect(ahead.shown).toBe('2027-02');
    expect(refreshMonths(ahead)).toEqual(['2027-02', '2027-03']);
    expect(Object.keys(ahead.months).sort()).toEqual(['2027-02', '2027-03']);
  });

  it('loads months through the source, fails on any failed month and comes back on a later refresh', async () => {
    const fake = fakeSlotSource({ '2026-12': dec28, '2027-01': january });
    fake.failing.add('2027-01');

    const start = initialState(christmas);
    const months = monthsToFetch(start);
    const results = await loadMonths(fake.source, months, never());
    expect(fake.asked).toEqual(['2026-12', '2027-01']);
    expect(results).toEqual({ '2026-12': dec28, '2027-01': 'failed' });

    const failed = monthsLoaded(loadStarted(start, months), results);
    expect(isFailed(failed)).toBe(true);
    expect(canPrev(failed)).toBe(false);
    expect(canNext(failed)).toBe(false);

    fake.failing.clear();
    const refreshing = refreshStarted(failed, christmas);
    // The failure stays shown until the new hours arrive.
    expect(isFailed(loadStarted(refreshing, refreshMonths(refreshing)))).toBe(true);
    const back = monthsLoaded(refreshing, await loadMonths(fake.source, refreshMonths(refreshing), never()));
    expect(fake.asked).toEqual(['2026-12', '2027-01', '2026-12', '2027-01']);
    expect(isFailed(back)).toBe(false);
    expect(back).toMatchObject({ shown: '2026-12', day: '2026-12-28', slot: null });
  });
});
