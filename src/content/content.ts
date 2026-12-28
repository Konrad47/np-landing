// The site's content as the build step wrote it (scripts/content.ts → content.generated.json),
// one export per Sanity document, with every `{token}` already filled in. Server code only: a client
// component gets what it shows as props and imports nothing but src/content/shared.ts, so this file
// never reaches the browser.
//
// No check runs here: the build step has already checked the file with the zod schema, and parsing
// it again would only cost the Worker processor time.

import type { ConsultationType } from '@/booking/consultation-types';
import { emailSender } from '@/contact-form/email-sender';
import { fillText, fillTokens, type TokenValues } from '@/components/rich-text';
import type { StatItem } from '@/sections/stats';
import generated from './content.generated.json';
import { collections, documents, textKinds, tokens, type Field, type ValueKind } from './model';
import type { Cover } from './schema';
import type { Block, Content } from './shared';
import { isHiddenHref, visibilityOf, type Visibility } from './visibility';

export type { Cover } from './schema';

/** One article as the pages show it: tokens filled, topic names in the order they were picked, the cover as the site's own files. */
export type Article = Omit<Content['articles'][number], 'okladka'> & { okladka: Cover };

const raw = generated as unknown as Omit<Content, 'articles'> & { articles: Article[]; source: 'snapshot' | 'live'; bookingTypes: ConsultationType[] };

/** Where this build's content came from: the committed seed, or the published Sanity dataset. */
export const source = raw.source;

/**
 * The public Cal.com consultation types the calendar offers, in Cal.com's order, as the build read
 * them. Empty with the calendar off, with a one-event link, or when the profile has no public type.
 */
export const bookingTypes: ConsultationType[] = raw.bookingTypes;

/** Which parts of the site are shown, from the Studio's switches: computed once, when the build loads the content. */
export const visibility: Visibility = visibilityOf(raw, raw.articles.length);

// ---- Tokens, filled once here --------------------------------------------------------------

/** The values of the `{tokens}`, read from the unfilled Dane kontaktowe, and the form's email service. */
function tokenValuesOf({ daneKontaktowe }: Pick<Content, 'daneKontaktowe'>): TokenValues {
  const { gabinet1, gabinet2 } = daneKontaktowe;
  return {
    'od roku': String(daneKontaktowe.odRoku),
    'długość sesji': daneKontaktowe.dlugoscSesji,
    adres: `${gabinet1.ulica}, ${gabinet1.miasto}`,
    'gabinet 1 przy': gabinet1.ulicaPoPrzy,
    'gabinet 2 nazwa': gabinet2.nazwa,
    'gabinet 2 przy': gabinet2.ulicaPoPrzy,
    'e-mail': daneKontaktowe.email,
    ...(emailSender ? { 'usługa e-mail': emailSender.service } : {}),
  };
}

const values = tokenValuesOf(raw);

// A token without a value (`{usługa e-mail}` while no email service is set) may appear only in its
// `onlyIn` fields, which the pages show only when the token has its value; those fields stay as
// written. Any other missing value makes `fillText` throw, so the build fails rather than show `{…}`.
const leftAsWritten: readonly string[] = tokens.flatMap((token) => (values[token.name] === undefined && 'onlyIn' in token ? token.onlyIn : []));

const isText = (kind: ValueKind) => (textKinds as readonly string[]).includes(kind);

/** The blocks with every link to a hidden part taken off their words, which stay as plain text. */
function unlinkHidden(blocks: readonly Block[]): Block[] {
  return blocks.map((block) => {
    const hidden = new Set(block.markDefs.filter((def) => isHiddenHref(def.href, visibility)).map((def) => def._key));
    if (hidden.size === 0) return block;
    return {
      ...block,
      children: block.children.map((span) => ({ ...span, marks: span.marks.filter((mark) => !hidden.has(mark)) })),
      markDefs: block.markDefs.filter((def) => !hidden.has(def._key)),
    };
  });
}

/** One text value filled: plain text through `fillText`, formatted blocks through `fillTokens` and `unlinkHidden`. */
function fillValue(kind: ValueKind, value: unknown, path: string): unknown {
  if (!isText(kind) || value === undefined) return value;
  const asWritten = leftAsWritten.includes(path);
  if (typeof value === 'string') return asWritten ? value : fillText(value, values);
  return unlinkHidden(asWritten ? (value as Block[]) : fillTokens(value as Block[], values));
}

/** The fields of one object, by the model: text kinds filled, everything else (ids, addresses, PDFs, numbers) as it is. */
function fillFields(fields: readonly Field[], object: Record<string, unknown>, path: string): Record<string, unknown> {
  const result = { ...object };
  for (const field of fields) {
    const value = object[field.name];
    const at = `${path}.${field.name}`;
    if (value === undefined) continue;
    if (field.kind === 'obiekt') result[field.name] = fillFields(field.fields, value as Record<string, unknown>, at);
    else if (field.kind === 'lista') {
      const { item } = field;
      result[field.name] = (value as unknown[]).map((entry) =>
        typeof item === 'string' ? fillValue(item, entry, at) : fillFields(item.fields, entry as Record<string, unknown>, at),
      );
    } else result[field.name] = fillValue(field.kind, value, at);
  }
  return result;
}

const content = Object.fromEntries(
  documents.map((d) => [d.type, fillFields(d.fields, (raw as unknown as Record<string, Record<string, unknown>>)[d.type] ?? {}, d.type)]),
) as unknown as Content;

// ---- Articles ------------------------------------------------------------------------------

/** Newest first by date; articles of the same day by title. */
export function sortArticles<A extends { data: string; tytul: string }>(list: readonly A[]): A[] {
  return [...list].sort((a, b) => (a.data === b.data ? a.tytul.localeCompare(b.tytul, 'pl') : a.data < b.data ? 1 : -1));
}

/** The topic names that at least one article uses, in the order of the topic list. */
export function usedTopicsOf(list: readonly { tematy: readonly string[] }[], topicList: readonly { nazwa: string }[]): string[] {
  return topicList.map((t) => t.nazwa).filter((name) => list.some((article) => article.tematy.includes(name)));
}

const articleFields: readonly Field[] = collections.find((c) => c.type === 'artykul')?.fields ?? [];

/** The published articles, newest first, with every `{token}` filled in. Empty when none is published. */
export const articles: Article[] = sortArticles(raw.articles.map((article) => fillFields(articleFields, article, 'artykul') as unknown as Article));

/** The topics the filter on /artykuly offers: those some article uses, in the order Natalia set. */
export const usedTopics: string[] = usedTopicsOf(articles, raw.articleTopics);

export const {
  powitanie,
  cytat,
  oMnie,
  liczby,
  jakPomagam,
  diagnozaAdhd,
  opinieNaglowek,
  faqNaglowek,
  terminy,
  kalendarzRezerwacji,
  kontakt,
  dlaPacjenta,
  prywatnosc,
  regulamin,
  strona404,
  daneKontaktowe,
  opinie,
  kwestionariusze,
  pytaniaFaq,
  ustawieniaSeo,
} = content;

/** The texts of the Artykuły section: heading, intro, teaser heading, closing line and the list page's SEO. */
export const articlesPage = content.artykulyStrona;

/** The three figures of the Liczby section, as the client component `Stats` takes them. */
export function statItems(numbers: Content['liczby']): StatItem[] {
  return [numbers.liczba1, numbers.liczba2, numbers.liczba3].map(({ tekst, liczba, podpis }) => ({
    label: podpis,
    text: tekst,
    ...(liczba === undefined ? {} : { number: liczba }),
  }));
}
