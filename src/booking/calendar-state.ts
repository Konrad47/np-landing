// What the booking calendar shows, as pure transitions over one state, so a reducer can hold it and
// tests can drive it. No React, no DOM: the view renders this state and starts the loads it asks for.
import { addMonths, warsawDate } from './dates.ts';
import type { MonthKey, MonthSlots, SlotSource } from './slots.ts';

/** A month being fetched for the first time, its free hours, or its failure. */
export type MonthEntry = 'loading' | 'failed' | MonthSlots;

/** Each fetched month's free hours, or its failure. */
export type LoadResults = Record<MonthKey, MonthSlots | 'failed'>;

export type CalendarState = {
  /** The month and date in Warsaw at the last load or refresh. */
  today: { month: MonthKey; date: string };
  months: Record<MonthKey, MonthEntry>;
  /** The month on screen. */
  shown: MonthKey;
  /** The pressed day, `YYYY-MM-DD`. */
  day: string | null;
  /** The chosen start, a UTC ISO string. */
  slot: string | null;
  /** `taken`: a refresh found the chosen hour booked by someone else. */
  notice: 'taken' | null;
  /** Whether the first month with a free hour has been chosen; until then nothing is shown. */
  opened: boolean;
};

function todayAt(now: Date): CalendarState['today'] {
  const date = warsawDate(now.toISOString());
  return { month: date.slice(0, 7), date };
}

export function initialState(now: Date): CalendarState {
  const today = todayAt(now);
  return { today, months: {}, shown: today.month, day: null, slot: null, notice: null, opened: false };
}

/** A month's free hours, when they are known. */
export function slotsOf(state: CalendarState, month: MonthKey): MonthSlots | null {
  const entry = state.months[month];
  return typeof entry === 'object' ? entry : null;
}

/** The earliest day with a free hour. */
function earliestDay(slots: MonthSlots): string | null {
  return Object.keys(slots).filter((date) => slots[date]!.length > 0).sort()[0] ?? null;
}

/** The shown month and the one after it: the months the calendar keeps loaded. */
export function refreshMonths(state: CalendarState): MonthKey[] {
  return [state.shown, addMonths(state.shown, 1)];
}

/** The months to fetch now: the shown one and the next, when neither fetched nor fetching. */
export function monthsToFetch(state: CalendarState): MonthKey[] {
  return refreshMonths(state).filter((month) => !(month in state.months));
}

/** Any failed month makes the calendar failed, so the view shows the fallback card. */
export function isFailed(state: CalendarState): boolean {
  return Object.values(state.months).includes('failed');
}

/** The first month is not chosen yet, or the shown month has no hours yet: the view draws placeholder days. */
export function isLoading(state: CalendarState): boolean {
  if (isFailed(state)) return false;
  return !state.opened || !slotsOf(state, state.shown);
}

/** Back, but never before the current month, and not while loading. */
export function canPrev(state: CalendarState): boolean {
  return state.shown > state.today.month && !isLoading(state) && !isFailed(state);
}

/** Forward, only to a loaded month with a free hour. */
export function canNext(state: CalendarState): boolean {
  const following = slotsOf(state, addMonths(state.shown, 1));
  return following !== null && earliestDay(following) !== null && !isLoading(state) && !isFailed(state);
}

/** Puts `month` on screen with its earliest free day pressed and no hour chosen. */
function show(state: CalendarState, month: MonthKey): CalendarState {
  const slots = slotsOf(state, month);
  return { ...state, shown: month, day: slots && earliestDay(slots), slot: null, notice: null };
}

/** Fits the choice to the shown month's hours: a vanished hour is cleared with a notice, a day left without hours gives way to the earliest free day. */
function reconcile(state: CalendarState): CalendarState {
  const slots = slotsOf(state, state.shown);
  if (!slots) return state;
  let { day, slot, notice } = state;
  if (day && slot && !slots[day]?.includes(slot)) {
    slot = null;
    notice = 'taken';
  }
  if (!day || !slots[day]?.length) {
    day = earliestDay(slots);
    slot = null;
  }
  return day === state.day && slot === state.slot && notice === state.notice ? state : { ...state, day, slot, notice };
}

/** Marks the months not yet held as loading. A month with old hours, or a failure, keeps them until its new data arrives. */
export function loadStarted(state: CalendarState, months: MonthKey[]): CalendarState {
  const missing = months.filter((month) => !(month in state.months));
  if (missing.length === 0) return state;
  return { ...state, months: { ...state.months, ...Object.fromEntries(missing.map((month) => [month, 'loading' as const])) } };
}

/** Takes in fetched months. The first time the current month and the next are both known, opens on the first of them with a free hour. */
export function monthsLoaded(state: CalendarState, results: LoadResults): CalendarState {
  const loaded = { ...state, months: { ...state.months, ...results } };
  if (loaded.opened) return reconcile(loaded);

  const current = slotsOf(loaded, loaded.today.month);
  const following = addMonths(loaded.today.month, 1);
  const after = slotsOf(loaded, following);
  if (!current || !after) return loaded;
  const first = earliestDay(current) === null && earliestDay(after) !== null ? following : loaded.today.month;
  return show({ ...loaded, opened: true }, first);
}

/** Presses a day of the shown month that has a free hour. */
export function dayPressed(state: CalendarState, date: string): CalendarState {
  if (!slotsOf(state, state.shown)?.[date]?.length) return state;
  return { ...state, day: date, slot: null, notice: null };
}

/** Chooses a free hour of the pressed day. */
export function hourPressed(state: CalendarState, start: string): CalendarState {
  if (!state.day || !slotsOf(state, state.shown)?.[state.day]?.includes(start)) return state;
  return { ...state, slot: start, notice: null };
}

export function prev(state: CalendarState): CalendarState {
  return canPrev(state) ? show(state, addMonths(state.shown, -1)) : state;
}

/** After it, `monthsToFetch` asks for the month after the new one. */
export function next(state: CalendarState): CalendarState {
  return canNext(state) ? show(state, addMonths(state.shown, 1)) : state;
}

/**
 * Starts a refresh at `now`. A new current month moves `shown` up to it when it was behind. Every
 * month but the shown one and the next is dropped; those two keep their hours on screen while the
 * view fetches `refreshMonths` again.
 */
export function refreshStarted(state: CalendarState, now: Date): CalendarState {
  const today = todayAt(now);
  let moved: CalendarState = { ...state, today };
  if (moved.shown < today.month) moved = show(moved, today.month);
  const kept = refreshMonths(moved);
  const months = Object.fromEntries(Object.entries(moved.months).filter(([month]) => kept.includes(month)));
  return { ...moved, months };
}

/** Fetches the months in parallel. Never rejects: a month that fails is `failed` in the result. */
export async function loadMonths(source: SlotSource, months: MonthKey[], signal: AbortSignal): Promise<LoadResults> {
  const settled = await Promise.allSettled(months.map((month) => source.month(month, signal)));
  return Object.fromEntries(
    settled.map((result, index) => [months[index]!, result.status === 'fulfilled' ? result.value : ('failed' as const)]),
  );
}
