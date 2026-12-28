import { describe, expect, it } from 'vitest';
import { bookingPageHref, slotHref } from '@/booking/booking-link';

const booking = { user: 'jan-testowy', event: 'konsultacja' };

describe('booking links', () => {
  it('links to the booking page', () => {
    expect(bookingPageHref(booking)).toBe('https://cal.com/jan-testowy/konsultacja');
  });

  it('links to the profile page when there is no event', () => {
    expect(bookingPageHref({ user: 'jan-testowy' })).toBe('https://cal.com/jan-testowy');
  });

  it('links to one hour, with the month and date as Warsaw has them', () => {
    // 23:30 UTC on 31 January is already 1 February in Warsaw.
    const href = slotHref(booking, '2027-01-31T23:30:00.000Z');
    const url = new URL(href);
    expect(url.origin + url.pathname).toBe(bookingPageHref(booking));
    expect(Object.fromEntries(url.searchParams)).toEqual({
      month: '2027-02',
      date: '2027-02-01',
      slot: '2027-01-31T23:30:00.000Z',
      'cal.tz': 'Europe/Warsaw',
    });
    expect(href).toContain('cal.tz=Europe%2FWarsaw');
  });
});
