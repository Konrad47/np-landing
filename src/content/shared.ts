// What client components and the build script may import about content: no import of the
// generated content file, so the content never reaches the browser's JavaScript through here.

export type { Content } from './schema.ts';
export type { Block, LinkDef, PdfFile, Span, TokenName, Topic } from './model.ts';

/** The first filter on /dla-pacjenta, which shows every questionnaire. */
export const allTopics = 'Wszystkie';

/** Where a questionnaire's PDF is served: `/materialy/<id>.pdf`. */
export function pdfHref(scale: { id: string }): string {
  return `/materialy/${scale.id}.pdf`;
}

/** Where the scoring cards are served. */
export const scoringCardsHref = '/materialy/punktacja.pdf';

// A date with no time is read as midnight UTC, so it is written in UTC too: the build machine's time
// zone would otherwise move it by a day.
const dateFormat = new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** A date such as 2025-12-03 in Polish words: "3 grudnia 2025". */
export function polishDate(date: string): string {
  return dateFormat.format(new Date(date));
}

const plural = new Intl.PluralRules('pl');

/** "spotkanie" in the form that follows the number `count`: 1 spotkanie, 3 spotkania, 5 spotkań, 22 spotkania. */
export function packageNoun(count: number): string {
  switch (plural.select(count)) {
    case 'one':
      return 'spotkanie';
    case 'many':
      return 'spotkań';
    default:
      // `few`, and `other` for fractions ("2,5 spotkania").
      return 'spotkania';
  }
}
