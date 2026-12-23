// The questionnaires on /dla-pacjenta, from Kwestionariusze, with their tokens filled. Server code
// only: the client catalogue gets them as props.

import type { Scale } from '@/patient/scale-catalogue';
import { kwestionariusze } from './content';
import { allTopics, pdfHref } from './shared';

export const scales: Scale[] = kwestionariusze.kwestionariusze.map((item) => ({
  id: item.identyfikator,
  name: item.skrot,
  title: item.pelnaNazwa,
  topic: item.temat,
  scope: item.zakres,
  description: item.opis,
  authors: item.autorzy,
  pdf: item.coZawieraPdf,
  href: pdfHref({ id: item.identyfikator }),
  links: (item.linki ?? []).map((link) => ({ text: link.tekst, href: link.adres })),
}));

/** Filter names: everything first, then the topics in order of first appearance. */
export const topics: string[] = [allTopics, ...new Set(scales.map((scale) => scale.topic))];
