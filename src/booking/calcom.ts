// The free hours read from Cal.com's public API, straight from the visitor's browser: no key, no
// cookies. Anything but the expected answer rejects.
import { monthDays, warsawDate } from './dates.ts';
import type { MonthKey, MonthSlots, SlotSource } from './slots.ts';

const timeoutMs = 10_000;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function unexpected(): never {
  throw new Error('Unexpected answer from Cal.com');
}

/** The starts in the answer, as UTC ISO strings. */
function starts(answer: unknown): string[] {
  if (!isObject(answer) || answer.status !== 'success' || !isObject(answer.data)) unexpected();
  return Object.values(answer.data).flatMap((day) => {
    if (!Array.isArray(day)) unexpected();
    return day.map((slot: unknown) => {
      if (!isObject(slot) || typeof slot.start !== 'string') unexpected();
      // An unparsable start makes toISOString throw.
      return new Date(slot.start).toISOString();
    });
  });
}

/** The month's starts by their date in Warsaw, not by the answer's keys. */
function byDate(month: MonthKey, all: string[]): MonthSlots {
  const slots: MonthSlots = {};
  for (const start of [...new Set(all)].sort()) {
    const date = warsawDate(start);
    if (date.startsWith(month)) (slots[date] ??= []).push(start);
  }
  return slots;
}

export function calcomSource({ user, event }: { user: string; event: string }): SlotSource {
  return {
    async month(month, signal) {
      const { days } = monthDays(month);
      const query = new URLSearchParams({
        username: user,
        eventTypeSlug: event,
        start: days[0]!,
        end: days.at(-1)!,
        timeZone: 'Europe/Warsaw',
      });

      // Not AbortSignal.any: Safari before 17.4 and Chrome before 116 lack it.
      const controller = new AbortController();
      const abort = () => controller.abort();
      if (signal.aborted) abort();
      else signal.addEventListener('abort', abort);
      const timer = setTimeout(abort, timeoutMs);
      try {
        const response = await fetch(`https://api.cal.com/v2/slots?${query}`, {
          headers: { 'cal-api-version': '2024-09-04' },
          credentials: 'omit',
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Cal.com answered ${response.status}`);
        return byDate(month, starts(await response.json()));
      } finally {
        clearTimeout(timer);
        signal.removeEventListener('abort', abort);
      }
    },
  };
}
