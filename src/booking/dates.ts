// The calendar's dates, as they are in Poland, wherever the visitor is. A date (`YYYY-MM-DD`) has no
// time, so it is read as midnight UTC and written in UTC, as `polishDate` does.
import type { MonthKey } from './slots.ts';

const warsawParts = new Intl.DateTimeFormat('en-GB', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Europe/Warsaw' });
const hour = new Intl.DateTimeFormat('pl-PL', { hour: 'numeric', minute: '2-digit', timeZone: 'Europe/Warsaw' });
const titleFormat = new Intl.DateTimeFormat('pl-PL', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const nameFormat = new Intl.DateTimeFormat('pl-PL', { month: 'long', timeZone: 'UTC' });
const dayFormat = new Intl.DateTimeFormat('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const shortDayFormat = new Intl.DateTimeFormat('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

/** The date in Warsaw at the moment `iso`. */
export function warsawDate(iso: string): string {
  const parts = warsawParts.formatToParts(new Date(iso));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((found) => found.type === type)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** The month in Warsaw at the moment `now`. */
export function warsawMonth(now: Date): MonthKey {
  return warsawDate(now.toISOString()).slice(0, 7);
}

function firstDay(month: MonthKey): Date {
  return new Date(`${month}-01`);
}

/** The month `count` months after `month`, or before it when `count` is negative. */
export function addMonths(month: MonthKey, count: number): MonthKey {
  const date = firstDay(month);
  date.setUTCMonth(date.getUTCMonth() + count);
  return date.toISOString().slice(0, 7);
}

/** A month's grid with Monday first: the empty cells before the 1st, then every date. */
export function monthDays(month: MonthKey): { leadingBlanks: number; days: string[] } {
  const first = firstDay(month);
  // Day 0 of the next month is the last day of this one.
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return {
    leadingBlanks: (first.getUTCDay() + 6) % 7,
    days: Array.from({ length }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`),
  };
}

/** "Styczeń 2027". */
export function monthTitle(month: MonthKey): string {
  const title = titleFormat.format(firstDay(month));
  return title.charAt(0).toLocaleUpperCase('pl') + title.slice(1);
}

/** "styczeń". */
export function monthName(month: MonthKey): string {
  return nameFormat.format(firstDay(month));
}

/** "czwartek, 7 stycznia 2027". */
export function dayLabel(date: string): string {
  return dayFormat.format(new Date(date));
}

/** "czwartek, 7 stycznia". */
export function shortDayLabel(date: string): string {
  return shortDayFormat.format(new Date(date));
}

/** "9:00", the time in Warsaw. */
export function hourLabel(iso: string): string {
  return hour.format(new Date(iso));
}
