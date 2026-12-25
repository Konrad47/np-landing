// The free hours of the booking calendar, as the view reads them, whatever serves them.

/** A month, `YYYY-MM`. */
export type MonthKey = string;

/** A month's free hours: a date in Warsaw (`YYYY-MM-DD`) to that day's starts, as UTC ISO strings, ascending. Days without hours are absent. */
export type MonthSlots = Record<string, string[]>;

export type SlotSource = {
  /** Rejects on any failure, so wrong hours are never shown. */
  month(month: MonthKey, signal: AbortSignal): Promise<MonthSlots>;
};
