// The questions of the FAQ section, from Pytania FAQ, in the order Natalia set.

import { pytaniaFaq } from './content';
import type { Block } from './shared';

/** `answer`: paragraphs with their tokens filled in, for `RichText`. */
export type Question = { question: string; answer: Block[] };

export const faq: Question[] = pytaniaFaq.pytania.map(({ pytanie, odpowiedz }) => ({ question: pytanie, answer: odpowiedz }));
