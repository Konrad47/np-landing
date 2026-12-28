// What Natalia helps with: the foldable entries of the section "wsparcie", from Jak pomagam › Obszary.

import { jakPomagam, visibility } from './content';
import type { Block } from './shared';
import { isHiddenHref } from './visibility';

export type SupportArea = {
  title: string;
  /** Paragraphs with their tokens filled in, for `RichText`. */
  text: Block[];
  link?: { text: string; href: string };
};

export const supportAreas: SupportArea[] = jakPomagam.obszary.map(({ tytul, opis, link }) => ({
  title: tytul,
  text: opis,
  ...(link && !isHiddenHref(link.adres, visibility) ? { link: { text: link.tekst, href: link.adres } } : {}),
}));
