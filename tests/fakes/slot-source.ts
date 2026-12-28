import type { MonthKey, MonthSlots, SlotSource } from '@/booking/slots';

// Takes the place of the Cal.com source in the calendar state tests. It serves fixed hours per
// month, fails the months in `failing`, and records every month it was asked for.
export function fakeSlotSource(slots: Record<MonthKey, MonthSlots>) {
  const asked: MonthKey[] = [];
  const failing = new Set<MonthKey>();
  const source = {
    async month(month, signal) {
      asked.push(month);
      if (signal.aborted) throw new Error('Aborted');
      if (failing.has(month)) throw new Error(`The stand-in source refuses ${month}.`);
      return slots[month] ?? {};
    },
  } satisfies SlotSource;
  return { source, asked, failing, slots };
}

// Takes the place of Cal.com for several consultation types: one stand-in source per slug, each
// with its own hours, and one record of every month asked for, with the slug it was asked for.
export function fakeSlotSources(slotsBySlug: Record<string, Record<MonthKey, MonthSlots>>) {
  const asked: { slug: string; month: MonthKey }[] = [];
  function sourceFor(slug: string): SlotSource {
    const { source } = fakeSlotSource(slotsBySlug[slug] ?? {});
    return {
      month(month, signal) {
        asked.push({ slug, month });
        return source.month(month, signal);
      },
    };
  }
  return { sourceFor, asked };
}
