// Reviews from ZnanyLekarz, quoted word for word, in the order Natalia set in Opinie.

import { opinie } from './content';

export type Review = {
  text: string;
  /** For machines, as in 2025-12-03. */
  date: string;
  /** For readers, as in "3 grudnia 2025". */
  dateText: string;
};

// A date with no time is read as midnight UTC, so it is written in UTC too: the build machine's time
// zone would otherwise move it by a day.
const dateFormat = new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const reviews: Review[] = opinie.opinie.map(({ tresc, data }) => ({
  text: tresc,
  date: data,
  dateText: dateFormat.format(new Date(data)),
}));
