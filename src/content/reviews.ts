// Reviews from ZnanyLekarz, quoted word for word, in the order Natalia set in Opinie.

import { opinie } from './content';
import { polishDate } from './shared';

export type Review = {
  text: string;
  /** For machines, as in 2025-12-03. */
  date: string;
  /** For readers, as in "3 grudnia 2025". */
  dateText: string;
};

export const reviews: Review[] = opinie.opinie.map(({ tresc, data }) => ({
  text: tresc,
  date: data,
  dateText: polishDate(data),
}));
