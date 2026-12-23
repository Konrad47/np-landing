// The site's content as the build step wrote it (scripts/content.ts → content.generated.json),
// one export per Sanity document, with every `{token}` already filled in. Server code only: a client
// component gets what it shows as props and imports nothing but src/content/shared.ts, so this file
// never reaches the browser.
//
// No check runs here: the build step has already checked the file with the zod schema, and parsing
// it again would only cost the Worker processor time.

import { emailSender } from '@/contact-form/email-sender';
import { fillText, fillTokens, type TokenValues } from '@/components/rich-text';
import type { StatItem } from '@/sections/stats';
import generated from './content.generated.json';
import { documents, textKinds, tokens, type Field, type ValueKind } from './model';
import type { Block, Content } from './shared';

const raw = generated as unknown as Content & { source: 'snapshot' | 'live' };

/** Where this build's content came from: the committed seed, or the published Sanity dataset. */
export const source = raw.source;

// ---- Tokens, filled once here --------------------------------------------------------------

/** The values of the `{tokens}`, read from the unfilled Dane kontaktowe, and the form's email service. */
function tokenValuesOf({ daneKontaktowe }: Content): TokenValues {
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

/** One text value filled: plain text through `fillText`, formatted blocks through `fillTokens`. */
function fillValue(kind: ValueKind, value: unknown, path: string): unknown {
  if (!isText(kind) || value === undefined || leftAsWritten.includes(path)) return value;
  return typeof value === 'string' ? fillText(value, values) : fillTokens(value as Block[], values);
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
  kontakt,
  dlaPacjenta,
  prywatnosc,
  strona404,
  daneKontaktowe,
  opinie,
  kwestionariusze,
  pytaniaFaq,
  ustawieniaSeo,
} = content;

/** The three figures of the Liczby section, as the client component `Stats` takes them. */
export function statItems(numbers: Content['liczby']): StatItem[] {
  return [numbers.liczba1, numbers.liczba2, numbers.liczba3].map(({ tekst, liczba, podpis }) => ({
    label: podpis,
    text: tekst,
    ...(liczba === undefined ? {} : { number: liczba }),
  }));
}
