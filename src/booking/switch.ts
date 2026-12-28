import { parseBookingLink } from '../content/model.ts';

// Read by next.config.ts at load, so the imports are relative `.ts` files. Build and server code only:
// no client module imports it, so the content model's field names stay out of the browser.

/** The booking settings as the content step writes them in content.generated.json. */
export type BookingSettings = { wlaczony: boolean; linkDoRezerwacji?: string };

export type BookingSwitch = { on: false } | { on: true; user: string; event?: string; link: string };

/**
 * Decides whether the calendar is on. The content step has already refused a calendar that is on
 * without a Cal.com link, so the error here only fires when that step was skipped.
 */
export function bookingSwitch(settings: BookingSettings): BookingSwitch {
  if (!settings.wlaczony) return { on: false };
  const link = settings.linkDoRezerwacji ?? '';
  const parsed = parseBookingLink(link);
  if (!parsed) {
    throw new Error(
      `kalendarzRezerwacji.wlaczony is on, but kalendarzRezerwacji.linkDoRezerwacji is not a Cal.com link (https://cal.com/<user> or https://cal.com/<user>/<event>): "${link}". Run "npm run content", which checks the content.`,
    );
  }
  return { on: true, ...parsed, link };
}

/** The sources the browser may fetch for the calendar: Cal.com's API while it is on, none otherwise. */
export function bookingConnectSources(settings: BookingSettings): string[] {
  return bookingSwitch(settings).on ? ['https://api.cal.com'] : [];
}
