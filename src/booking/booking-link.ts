// The links to Cal.com. Only this file knows its link parameters, which Cal.com does not document:
// if one stops working, the booking page still opens, only without the hour set.
import { warsawDate } from './dates.ts';

/** A profile (no `event`) or one consultation. */
type Booking = { user: string; event?: string };

export function bookingPageHref({ user, event }: Booking): string {
  return event ? `https://cal.com/${user}/${event}` : `https://cal.com/${user}`;
}

/** The booking page opened on the hour that starts at `start`, shown in Polish time. */
export function slotHref(booking: Booking, start: string): string {
  const date = warsawDate(start);
  const query = new URLSearchParams({ month: date.slice(0, 7), date, slot: start, 'cal.tz': 'Europe/Warsaw' });
  return `${bookingPageHref(booking)}?${query}`;
}
