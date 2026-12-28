import { describe, expect, it } from 'vitest';
import {
  addMonths,
  dayLabel,
  hourLabel,
  monthDays,
  monthName,
  monthTitle,
  shortDayLabel,
  warsawDate,
  warsawMonth,
} from '@/booking/dates';

describe('booking dates', () => {
  it('lays out a month with Monday first', () => {
    const december = monthDays('2026-12');
    expect(december.leadingBlanks).toBe(1);
    expect(december.days).toHaveLength(31);
    expect([december.days[0], december.days.at(-1)]).toEqual(['2026-12-01', '2026-12-31']);
    expect(monthDays('2027-02')).toMatchObject({ leadingBlanks: 0, days: { length: 28 } });
    expect(monthDays('2028-02')).toMatchObject({ leadingBlanks: 1, days: { length: 29 } });
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2027-01', -1)).toBe('2026-12');
  });

  it('gives the date in Warsaw around midnight and across the clock changes', () => {
    const cases: [string, string][] = [
      ['2027-01-07T22:59:59Z', '2027-01-07'],
      ['2027-01-07T23:00:00Z', '2027-01-08'],
      // 28 March 2027: Warsaw moves from UTC+1 to UTC+2.
      ['2027-03-27T23:30:00Z', '2027-03-28'],
      ['2027-03-28T21:59:00Z', '2027-03-28'],
      ['2027-03-28T22:30:00Z', '2027-03-29'],
      // 31 October 2027: back to UTC+1.
      ['2027-10-30T22:30:00Z', '2027-10-31'],
      ['2027-10-31T22:30:00Z', '2027-10-31'],
      ['2027-10-31T23:00:00Z', '2027-11-01'],
    ];
    for (const [start, date] of cases) expect(warsawDate(start), start).toBe(date);
  });

  it('writes months, days and hours in Polish', () => {
    expect(monthTitle('2027-01')).toBe('Styczeń 2027');
    expect(monthName('2027-01')).toBe('styczeń');
    expect(dayLabel('2027-01-07')).toBe('czwartek, 7 stycznia 2027');
    expect(shortDayLabel('2027-01-07')).toBe('czwartek, 7 stycznia');
    expect(hourLabel('2027-01-07T08:00:00.000Z')).toBe('9:00');
    expect(warsawMonth(new Date('2026-12-31T23:30:00Z'))).toBe('2027-01');
  });
});
