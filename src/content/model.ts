// The content model: every document Natalia edits in Sanity, its fields and their rules. Both the
// build's zod schema (src/content/schema.ts) and the Studio's schema (studio/schemas) are made from
// it, so the Studio refuses to publish what the build would reject.
//
// This module has no imports, so that the Studio, the build script (run by Node's type stripping)
// and client components can all load it. Keep it that way: erasable syntax only.
//
// Most documents are fixed ones (singletons) whose id equals their type. The collections (articles
// and their topics) hold many documents each. Every field is required unless it says
// `optional: true`. Field names are what Sanity stores; titles and hints are what Natalia sees.

// ---- Field kinds -------------------------------------------------------------------------

/**
 * - `tekst`: one line of plain text. `akapit`: plain text over several lines.
 * - `akcent`: one block whose words may carry the accent (`em`). `wiersz`: one block with bold and
 *   links, rendered without `<p>`. `opis`: blocks with bold and links. `dokument`: as `opis`, plus
 *   `h2` headings. `tresc`: as `dokument`, plus bullet and numbered lists of one level.
 * - `liczba`: a whole number within `min`–`max`. `adres`: a link address (`https: true` allows
 *   https only). `pdf`: an uploaded PDF. `id`: a slug made from the field named in `from`,
 *   unique in its list. `data`: a date. `temat`: one of `topics`.
 * - `obraz`: an uploaded JPEG, PNG or WebP image. `tematy`: one or more article topics, each once;
 *   the Studio stores references, the build reads them as topic names.
 * - `przelacznik`: on/off; stored as true or false. Not a text kind.
 */
export type ValueKind =
  | 'tekst'
  | 'akapit'
  | 'akcent'
  | 'opis'
  | 'wiersz'
  | 'dokument'
  | 'tresc'
  | 'liczba'
  | 'adres'
  | 'pdf'
  | 'id'
  | 'data'
  | 'temat'
  | 'obraz'
  | 'tematy'
  | 'przelacznik';

/** The kinds that hold text, and so may hold tokens. */
export type TextKind = 'tekst' | 'akapit' | 'akcent' | 'opis' | 'wiersz' | 'dokument' | 'tresc';
export const textKinds: readonly TextKind[] = ['tekst', 'akapit', 'akcent', 'opis', 'wiersz', 'dokument', 'tresc'];

/** The kinds stored as Portable Text. */
export type RichKind = 'akcent' | 'opis' | 'wiersz' | 'dokument' | 'tresc';

type FieldBase = {
  readonly name: string;
  readonly title: string;
  /** Shown under the field's title in the Studio. */
  readonly hint?: string;
  readonly optional?: true;
};

export type ValueField = FieldBase & {
  readonly kind: ValueKind;
  readonly min?: number;
  readonly max?: number;
  /** For `id`: the field the slug is made from. */
  readonly from?: string;
  /** For `adres`: allow `https://` addresses only. */
  readonly https?: true;
  /** For `tekst`: the value must be an e-mail address (`emailPattern`). */
  readonly email?: true;
  /**
   * For an optional `przelacznik`: what the site does while the switch is missing (true: shown, false:
   * off). The Studio starts a new document with it, and the one-time script fills it in.
   */
  readonly whenMissing?: boolean;
};

/** A fixed set of fields shown together. */
export type ObjectField = FieldBase & { readonly kind: 'obiekt'; readonly fields: readonly Field[] };

/** Items Natalia can add, drag and remove; the page shows them in this order. */
export type ListField = FieldBase & {
  readonly kind: 'lista';
  /** The fewest items allowed. */
  readonly min: number;
  /** A list of plain values of one kind, or of items with fields. */
  readonly item: ValueKind | ListItem;
  /** The item field whose values must differ from each other. */
  readonly unique?: string;
};

export type ListItem = { readonly title: string; readonly fields: readonly Field[] };

export type Field = ValueField | ObjectField | ListField;

/** `sekcje`: inside "Strona główna – sekcje"; `strony`: the other pages; `dane`: shared data, after a divider. */
export type Group = 'sekcje' | 'strony' | 'dane';

export type DocumentDef = { readonly type: string; readonly title: string; readonly group: Group; readonly fields: readonly Field[] };

/** A type with many documents, each with its own id; listed in the Studio after the pages. */
export type CollectionDef = { readonly type: string; readonly title: string; readonly fields: readonly Field[] };

export const groupTitles: Readonly<Record<Group, string>> = {
  sekcje: 'Strona główna – sekcje',
  strony: 'Strony',
  dane: 'Dane',
};

// ---- Rules shared by the build and the Studio --------------------------------------------

/** What each formatted kind allows. Nothing else (no other styles, marks or lists) is allowed. Lists have one level. */
export const richRules = {
  akcent: { single: true, styles: ['normal'], decorators: ['em'], link: false, lists: [] },
  wiersz: { single: true, styles: ['normal'], decorators: ['strong'], link: true, lists: [] },
  opis: { single: false, styles: ['normal'], decorators: ['strong'], link: true, lists: [] },
  dokument: { single: false, styles: ['normal', 'h2'], decorators: ['strong'], link: true, lists: [] },
  tresc: { single: false, styles: ['normal', 'h2'], decorators: ['strong'], link: true, lists: ['bullet', 'number'] },
} as const satisfies Record<
  RichKind,
  { single: boolean; styles: readonly string[]; decorators: readonly string[]; link: boolean; lists: readonly ('bullet' | 'number')[] }
>;

/** The Studio's names for the marks. */
export const markTitles = { em: 'Akcent', strong: 'Pogrubienie', link: 'Link' } as const;
/** The Studio's names for the lists. */
export const listTitles = { bullet: 'Lista', number: 'Lista numerowana' } as const;

/** A link address, in text and in `adres` fields. */
export const addressPattern = /^(https:\/\/|mailto:|tel:|#|\/)/;
export const httpsPattern = /^https:\/\//;
/** An e-mail address, in `tekst` fields marked `email: true`. */
export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** What the Studio and the build say about a value that is not an e-mail address. */
export const emailMessage = 'Wpisz adres e-mail, na przykład gabinet@example.pl.';
/** An `id`: lowercase letters and digits, words joined by single hyphens. */
export const idPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/**
 * The `id`s no questionnaire may take: its PDF is served as `/materialy/<id>.pdf`, and
 * `punktacja.pdf` is the scoring cards (`scoringCardsHref` in shared.ts).
 */
export const reservedIds = ['punktacja'] as const;

export function isReservedId(id: string): boolean {
  return (reservedIds as readonly string[]).includes(id);
}

export const pdfMimeType = 'application/pdf';
/** The largest file a Worker serves as a static asset. */
export const pdfMaxBytes = 25 * 1024 * 1024;
/** How every PDF file starts. */
export const pdfMagic = '%PDF-';

/** The cover formats the build can resize; anything else is refused. */
export const imageMimeTypes = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** The problem with an uploaded image's type, or null. An unknown type is not judged. */
export function checkImageAsset(asset: { mimeType?: unknown }): string | null {
  if (asset.mimeType !== undefined && !(imageMimeTypes as readonly unknown[]).includes(asset.mimeType)) return 'Okładka musi być plikiem JPG, PNG lub WebP.';
  return null;
}

// ---- Booking switches --------------------------------------------------------------------

/**
 * A Cal.com booking link: a profile, `https://cal.com/<user>`, or one consultation,
 * `https://cal.com/<user>/<event>`; an optional trailing slash, nothing after it. Each part starts with a letter or digit, then letters, digits, `.`, `_` or `-`.
 */
const bookingLinkPattern = /^https:\/\/cal\.com\/([A-Za-z0-9][A-Za-z0-9._-]*)(?:\/([A-Za-z0-9][A-Za-z0-9._-]*))?\/?$/;

/** The user of a Cal.com booking link, with the event when it names one, or null when it is not one. */
export function parseBookingLink(link: string): { user: string; event?: string } | null {
  const [, user, event] = bookingLinkPattern.exec(link) ?? [];
  if (!user) return null;
  return event ? { user, event } : { user };
}

/** Whether Dane firmy hold the required name, address and NIP. The Studio passes its own loose value. */
export function hasFirmDetails(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const { nazwa, adres, nip } = value as Record<string, unknown>;
  return [nazwa, adres, nip].every((part) => typeof part === 'string' && !isBlankText(part));
}

/** What the booking chain reads: both switches, the link as written and whether Dane firmy are filled in. */
export type SwitchState = { readonly kalendarzOn: boolean; readonly link?: string; readonly regulaminOn: boolean; readonly firmDetails: boolean };

/** One field that breaks the chain, with the message Natalia sees. */
export type SwitchProblem = { readonly document: string; readonly field: string; readonly message: string };

/**
 * The problems of the booking chain: Regulamin on needs Dane firmy; Kalendarz on needs Regulamin on
 * and a link; a link must be a Cal.com profile or consultation, even while the calendar is off. Without
 * `changed` (the build) these come in that order. With `changed` (a Studio rule), a reverse move on
 * that field adds its own message: Regulamin switched off under a calendar that is on, or Dane firmy
 * removed under Regulamin that is on.
 */
export function switchProblems(state: SwitchState, changed?: { readonly document: string; readonly field: string }): SwitchProblem[] {
  const link = state.link?.trim() ?? '';
  const problems: SwitchProblem[] = [];
  const termsWithoutFirm = state.regulaminOn && !state.firmDetails;
  const calendarWithoutTerms = state.kalendarzOn && !state.regulaminOn;
  if (termsWithoutFirm) {
    problems.push({
      document: 'regulamin',
      field: 'wlaczony',
      message: 'Regulamin można włączyć dopiero po uzupełnieniu danych firmy (Dane kontaktowe › Dane firmy: nazwa, adres, NIP).',
    });
  }
  if (calendarWithoutTerms) {
    problems.push({
      document: 'kalendarzRezerwacji',
      field: 'wlaczony',
      message: 'Kalendarz można włączyć dopiero, gdy regulamin jest włączony (Regulamin › Regulamin na stronie).',
    });
  }
  if (state.kalendarzOn && link === '') {
    problems.push({ document: 'kalendarzRezerwacji', field: 'wlaczony', message: 'Kalendarz można włączyć dopiero po wklejeniu linku do rezerwacji z Cal.com.' });
  }
  if (link !== '' && !parseBookingLink(state.link ?? '')) {
    problems.push({
      document: 'kalendarzRezerwacji',
      field: 'linkDoRezerwacji',
      message: 'Link do rezerwacji musi mieć postać https://cal.com/nazwa-uzytkownika (profil) albo https://cal.com/nazwa-uzytkownika/nazwa-konsultacji, bez niczego po nazwie.',
    });
  }
  if (changed?.document === 'regulamin' && changed.field === 'wlaczony' && calendarWithoutTerms) {
    problems.push({ document: 'regulamin', field: 'wlaczony', message: 'Regulaminu nie można wyłączyć, dopóki kalendarz jest włączony. Najpierw wyłącz kalendarz.' });
  }
  if (changed?.document === 'daneKontaktowe' && changed.field === 'daneFirmy' && termsWithoutFirm) {
    problems.push({ document: 'daneKontaktowe', field: 'daneFirmy', message: 'Danych firmy nie można usunąć, dopóki regulamin jest włączony.' });
  }
  return problems;
}

/** The questionnaire topics, in the order of the filters on /dla-pacjenta. */
export const topics = ['ADHD i autyzm', 'Nastrój i emocje', 'Lęk i stres', 'Substancje i hazard'] as const;
export type Topic = (typeof topics)[number];

// ---- Stored values -----------------------------------------------------------------------

export type Span = { _type: 'span'; text: string; marks: string[] };
export type LinkDef = { _type: 'link'; _key: string; href: string };
/**
 * One Portable Text block. A span's mark is a decorator (`em`, `strong`) or the `_key` of a link.
 * A list item (`tresc` only) has `listItem` and `level`, which is always 1.
 */
export type Block = { _type: 'block'; style: 'normal' | 'h2'; children: Span[]; markDefs: LinkDef[]; listItem?: 'bullet' | 'number'; level?: number };

/**
 * An uploaded PDF once the build has resolved it: `url` is the Sanity asset's address, or the
 * seed file's `file:` address. The build checks that its bytes start with `pdfMagic`.
 */
export type PdfFile = { url: string; mimeType?: string; size?: number };

/** An uploaded image once the build has resolved it: the Sanity asset's address, or the seed file's `file:` address. */
export type ImageFile = { url: string; mimeType?: string };

// ---- Tokens ------------------------------------------------------------------------------

/**
 * Facts stored once and put into text as `{name}`. The page fills them in while it is prerendered.
 * `onlyIn` lists the fields (document type and field names, joined by dots) that may use the token;
 * `noLink` means the token becomes a link itself, so it may not sit inside one.
 */
export const tokens = [
  { name: 'od roku', title: 'rok, od którego pracuję (Dane kontaktowe › Pracuję od roku)' },
  { name: 'długość sesji', title: 'długość sesji (Dane kontaktowe › Długość sesji)' },
  { name: 'adres', title: 'ulica i miasto Gabinetu 1' },
  { name: 'gabinet 1 przy', title: 'ulica Gabinetu 1 w formie po „przy”' },
  { name: 'gabinet 2 nazwa', title: 'nazwa Gabinetu 2' },
  { name: 'gabinet 2 przy', title: 'ulica Gabinetu 2 w formie po „przy”' },
  { name: 'e-mail', title: 'adres e-mail jako link', noLink: true },
  { name: 'usługa e-mail', title: 'nazwa usługi wysyłającej wiadomości z formularza', onlyIn: ['prywatnosc.zFormularzem'] },
] as const satisfies readonly { name: string; title: string; onlyIn?: readonly string[]; noLink?: true }[];

export type TokenName = (typeof tokens)[number]['name'];

/** What `checkTokens` and `isBlankBlocks` read of a block; loose, so that the Studio can pass its own values. */
export type TokenBlock = {
  readonly children?: readonly { readonly text?: unknown; readonly marks?: readonly string[] }[];
  readonly markDefs?: readonly { readonly _key?: string; readonly _type?: string }[];
};

const tokenPattern = /\{([^{}]*)\}/g;

/**
 * The first token problem in a field's value, or null. `field` is the document type and field
 * names joined by dots, without list positions (for example `pytaniaFaq.pytania.odpowiedz`).
 * Any `{…}` other than a listed token fails, a token used outside its `onlyIn` fields fails, a
 * `noLink` token inside a link fails, and so does a brace left without its pair (for example a
 * token split by formatting).
 */
export function checkTokens(value: string | readonly TokenBlock[], field: string): string | null {
  const parts: { text: string; linked: boolean }[] =
    typeof value === 'string'
      ? [{ text: value, linked: false }]
      : value.flatMap((block) =>
          (block.children ?? []).map((child) => ({
            text: typeof child.text === 'string' ? child.text : '',
            linked: (child.marks ?? []).some((mark) => (block.markDefs ?? []).some((def) => def._key === mark && def._type === 'link')),
          })),
        );
  for (const { text, linked } of parts) {
    for (const [, name] of text.matchAll(tokenPattern)) {
      const token: { name: string; onlyIn?: readonly string[]; noLink?: true } | undefined = tokens.find((t) => t.name === name);
      if (!token) return `Nieznany znacznik {${name}}. Dozwolone znaczniki: ${tokens.map((t) => `{${t.name}}`).join(', ')}.`;
      if (token.onlyIn && !token.onlyIn.includes(field)) return `Znacznika {${name}} nie można użyć w tym polu.`;
      if (token.noLink && linked) return `Znacznik {${name}} sam staje się linkiem, więc nie może być częścią innego linku.`;
    }
    if (/[{}]/.test(text.replace(tokenPattern, ''))) {
      return 'Nawias klamrowy bez pary. Znacznik ma postać {nazwa} i całe jedno formatowanie.';
    }
  }
  return null;
}

/** Whether a plain text holds nothing but spaces (or nothing at all). A required text may not. */
export function isBlankText(value: string): boolean {
  return value.trim() === '';
}

/** Whether formatted blocks hold nothing but spaces (or no blocks at all). A formatted field may not. */
export function isBlankBlocks(blocks: readonly TokenBlock[]): boolean {
  return blocks.every((block) => (block.children ?? []).every((child) => typeof child.text !== 'string' || isBlankText(child.text)));
}

/** The ids that occur more than once, each named once, in order of first repetition. Empty ids are skipped. */
export function findDuplicateIds(ids: readonly (string | undefined | null)[]): string[] {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const id of ids) {
    if (!id) continue;
    if (seen.has(id)) repeated.add(id);
    seen.add(id);
  }
  return [...repeated];
}

/** The problem with an uploaded file's type or size, or null. Unknown values are not judged. */
export function checkPdfAsset(asset: { mimeType?: unknown; size?: unknown }): string | null {
  if (asset.mimeType !== undefined && asset.mimeType !== pdfMimeType) return 'To nie jest plik PDF.';
  if (typeof asset.size === 'number' && asset.size > pdfMaxBytes) return 'Plik jest większy niż 25 MB.';
  return null;
}

// ---- Documents, in Studio order ----------------------------------------------------------

const nadtytul = { name: 'nadtytul', title: 'Nadtytuł', kind: 'tekst', hint: 'Mały napis nad nagłówkiem.' } as const;
const naglowek = { name: 'naglowek', title: 'Nagłówek', kind: 'akcent', hint: 'Zaznacz słowa i wybierz „Akcent”, aby je wyróżnić.' } as const;
const opisZdjecia = { name: 'opisZdjecia', title: 'Opis zdjęcia', kind: 'tekst', hint: 'Dla osób, które nie widzą zdjęcia.' } as const;

/** How the hint of every "… na stronie" switch of a section or page ends. */
const switchHintEnd = 'Linki do ukrytej części w tekstach stają się zwykłym tekstem. Zmiana działa po „Opublikuj zmiany na stronie”.';
/** The switch of a home section that the menu links to. */
const sectionHint = `Wyłączona sekcja znika ze strony głównej i z menu. ${switchHintEnd}`;

const stat = [
  { name: 'tekst', title: 'Tekst', kind: 'tekst', hint: 'Na przykład „ponad”. Liczba, jeśli jest, stoi po nim.' },
  { name: 'liczba', title: 'Liczba', kind: 'liczba', min: 0, max: 1000000, optional: true, hint: 'Liczona w górę po wejściu na sekcję.' },
  { name: 'podpis', title: 'Podpis', kind: 'tekst' },
] as const;

const address = [
  { name: 'ulica', title: 'Ulica', kind: 'tekst', hint: 'Na przykład „ul. Koncertowa 32c”.' },
  { name: 'ulicaPoPrzy', title: 'Ulica po „przy”', kind: 'tekst', hint: 'Na przykład „ul. Koncertowej 32c”.' },
  { name: 'miasto', title: 'Miasto', kind: 'tekst' },
  { name: 'linkDoMapy', title: 'Link do mapy', kind: 'adres', https: true },
] as const;

export const documents = [
  // Strona główna – sekcje, in page order.
  {
    type: 'powitanie',
    title: 'Powitanie',
    group: 'sekcje',
    fields: [nadtytul, naglowek, { name: 'podtytul', title: 'Podtytuł', kind: 'tekst' }],
  },
  {
    type: 'cytat',
    title: 'Cytat',
    group: 'sekcje',
    fields: [
      { name: 'wlaczony', title: 'Cytat na stronie', kind: 'przelacznik', optional: true, whenMissing: true, hint: `Wyłączony cytat znika ze strony głównej. ${switchHintEnd}` },
      { name: 'tresc', title: 'Treść', kind: 'akcent' },
      { name: 'podpis', title: 'Podpis', kind: 'tekst' },
      { name: 'rola', title: 'Rola', kind: 'tekst' },
    ],
  },
  {
    type: 'oMnie',
    title: 'O mnie',
    group: 'sekcje',
    fields: [
      {
        name: 'wlaczony',
        title: 'O mnie na stronie',
        kind: 'przelacznik',
        optional: true,
        whenMissing: true,
        hint: `Wyłączona sekcja znika ze strony głównej i z menu, a razem z nią sekcja Liczby. ${switchHintEnd}`,
      },
      nadtytul,
      naglowek,
      { name: 'opis', title: 'Opis', kind: 'opis' },
      { name: 'tytulListy', title: 'Tytuł listy', kind: 'tekst' },
      { name: 'wyksztalcenie', title: 'Wykształcenie i doświadczenie', kind: 'lista', min: 1, item: 'akapit' },
      opisZdjecia,
    ],
  },
  {
    type: 'liczby',
    title: 'Liczby',
    group: 'sekcje',
    fields: [
      { name: 'liczba1', title: 'Liczba 1', kind: 'obiekt', fields: stat },
      { name: 'liczba2', title: 'Liczba 2', kind: 'obiekt', fields: stat },
      { name: 'liczba3', title: 'Liczba 3', kind: 'obiekt', fields: stat },
    ],
  },
  {
    type: 'jakPomagam',
    title: 'Jak pomagam',
    group: 'sekcje',
    fields: [
      { name: 'wlaczony', title: 'Jak pomagam na stronie', kind: 'przelacznik', optional: true, whenMissing: true, hint: sectionHint },
      nadtytul,
      naglowek,
      { name: 'wstep', title: 'Wstęp', kind: 'akapit' },
      {
        name: 'obszary',
        title: 'Obszary',
        kind: 'lista',
        min: 1,
        item: {
          title: 'Obszar',
          fields: [
            { name: 'tytul', title: 'Tytuł', kind: 'tekst' },
            { name: 'opis', title: 'Opis', kind: 'opis' },
            {
              name: 'link',
              title: 'Link',
              kind: 'obiekt',
              optional: true,
              fields: [
                { name: 'tekst', title: 'Tekst', kind: 'tekst' },
                { name: 'adres', title: 'Adres', kind: 'adres' },
              ],
            },
          ],
        },
      },
      opisZdjecia,
    ],
  },
  {
    type: 'diagnozaAdhd',
    title: 'Diagnoza ADHD',
    group: 'sekcje',
    fields: [
      { name: 'wlaczony', title: 'Diagnoza ADHD na stronie', kind: 'przelacznik', optional: true, whenMissing: true, hint: sectionHint },
      nadtytul,
      naglowek,
      { name: 'cena', title: 'Cena pakietu (zł)', kind: 'liczba', min: 1, max: 100000, hint: 'Pełne złote. Ta sama cena trafia do opisu strony dla wyszukiwarek.' },
      { name: 'liczbaSpotkan', title: 'Liczba spotkań w pakiecie', kind: 'liczba', min: 2, max: 20, hint: 'Odmiana słowa „spotkanie” dobiera się sama.' },
      { name: 'opis', title: 'Opis', kind: 'opis' },
    ],
  },
  {
    type: 'opinieNaglowek',
    title: 'Opinie – nagłówek',
    group: 'sekcje',
    fields: [{ name: 'wlaczony', title: 'Opinie na stronie', kind: 'przelacznik', optional: true, whenMissing: true, hint: sectionHint }, naglowek],
  },
  {
    type: 'faqNaglowek',
    title: 'FAQ – nagłówek',
    group: 'sekcje',
    fields: [{ name: 'wlaczony', title: 'FAQ na stronie', kind: 'przelacznik', optional: true, whenMissing: true, hint: sectionHint }, nadtytul, naglowek],
  },
  {
    type: 'terminy',
    title: 'Terminy',
    group: 'sekcje',
    fields: [
      {
        name: 'wlaczony',
        title: 'Terminy na stronie',
        kind: 'przelacznik',
        optional: true,
        whenMissing: true,
        hint: `Wyłączona sekcja znika ze strony głównej razem z kalendarzem rezerwacji, a przyciski „Umów wizytę” prowadzą wtedy do sekcji Kontakt. ${switchHintEnd}`,
      },
      nadtytul,
      naglowek,
      { name: 'opis', title: 'Opis', kind: 'opis' },
      { name: 'wskazowka', title: 'Wskazówka', kind: 'opis', hint: 'Zdanie w karcie obok opisu.' },
    ],
  },
  {
    type: 'kalendarzRezerwacji',
    title: 'Kalendarz rezerwacji',
    group: 'sekcje',
    fields: [
      {
        name: 'wlaczony',
        title: 'Kalendarz na stronie',
        kind: 'przelacznik',
        hint: 'Włącz dopiero po włączeniu regulaminu i wklejeniu linku. Zmiana działa po „Opublikuj zmiany na stronie”.',
      },
      {
        name: 'linkDoRezerwacji',
        title: 'Link do rezerwacji',
        kind: 'adres',
        https: true,
        optional: true,
        hint: 'Link do profilu skopiowany z Cal.com, na przykład https://cal.com/nazwa, albo link do jednej konsultacji, na przykład https://cal.com/nazwa/konsultacja-online.',
      },
      {
        name: 'prywatnosc',
        title: 'Polityka prywatności – część o rezerwacji',
        kind: 'dokument',
        hint: 'Dopisywana na końcu polityki prywatności, gdy kalendarz jest włączony. Szkic do sprawdzenia przez prawnika.',
      },
    ],
  },
  {
    type: 'kontakt',
    title: 'Kontakt',
    group: 'sekcje',
    fields: [
      {
        name: 'formularzWlaczony',
        title: 'Formularz kontaktowy na stronie',
        kind: 'przelacznik',
        optional: true,
        whenMissing: false,
        hint: 'Formularz działa dopiero po podłączeniu domeny i kluczy (docs/hand-over.md § 6). Do tego czasu strona pokazuje kartę „Zadzwoń lub napisz”. Zmiana działa po „Opublikuj zmiany na stronie”.',
      },
      nadtytul,
      naglowek,
      { name: 'wstep', title: 'Wstęp', kind: 'akapit' },
      { name: 'naglowekKarty', title: 'Nagłówek karty', kind: 'tekst' },
      { name: 'uwaga', title: 'Uwaga przy formularzu', kind: 'wiersz', hint: 'Po tym zdaniu strona dodaje link „Jak przetwarzam dane?”.' },
    ],
  },

  // The other pages.
  {
    type: 'dlaPacjenta',
    title: 'Dla pacjenta',
    group: 'strony',
    fields: [
      {
        name: 'wlaczony',
        title: 'Dla pacjenta na stronie',
        kind: 'przelacznik',
        optional: true,
        whenMissing: true,
        hint: `Wyłączona strona znika z menu, ze stopki i z mapy strony, a jej adres pokazuje stronę 404. ${switchHintEnd}`,
      },
      naglowek,
      { name: 'wstep', title: 'Wstęp', kind: 'akapit' },
      { name: 'naglowekSekcji', title: 'Nagłówek sekcji', kind: 'akcent' },
      { name: 'opis', title: 'Opis', kind: 'opis' },
      { name: 'zakonczenie', title: 'Zakończenie', kind: 'akapit' },
    ],
  },
  {
    type: 'artykulyStrona',
    title: 'Artykuły – strona',
    group: 'strony',
    fields: [
      {
        name: 'wlaczony',
        title: 'Artykuły na stronie',
        kind: 'przelacznik',
        optional: true,
        whenMissing: true,
        hint: `Wyłączona strona Artykuły znika z menu, ze stopki i z mapy strony. Znikają też wszystkie artykuły i najnowsze artykuły na stronie głównej. ${switchHintEnd}`,
      },
      naglowek,
      { name: 'wstep', title: 'Wstęp', kind: 'akapit' },
      {
        name: 'zajawkaWlaczona',
        title: 'Najnowsze artykuły na stronie głównej',
        kind: 'przelacznik',
        optional: true,
        whenMissing: true,
        hint: `Trzy najnowsze artykuły pod nagłówkiem poniżej. Wyłączone znikają ze strony głównej, a strona Artykuły zostaje. ${switchHintEnd}`,
      },
      {
        name: 'naglowekZajawki',
        title: 'Nagłówek na stronie głównej',
        kind: 'akcent',
        hint: 'Nad trzema najnowszymi artykułami na stronie głównej. Zaznacz słowa i wybierz „Akcent”, aby je wyróżnić.',
      },
      { name: 'zakonczenie', title: 'Zakończenie', kind: 'akapit' },
      { name: 'seoTytul', title: 'Tytuł dla wyszukiwarek', kind: 'tekst' },
      { name: 'seoOpis', title: 'Opis dla wyszukiwarek', kind: 'akapit' },
    ],
  },
  {
    type: 'prywatnosc',
    title: 'Polityka prywatności',
    group: 'strony',
    fields: [
      { name: 'tytul', title: 'Tytuł', kind: 'tekst' },
      { name: 'bezFormularza', title: 'Bez formularza', kind: 'dokument', hint: 'Wersja na stronę bez formularza kontaktowego.' },
      {
        name: 'zFormularzem',
        title: 'Z formularzem',
        kind: 'dokument',
        hint: 'Wersja na stronę z formularzem kontaktowym. Tylko tu wolno użyć znacznika {usługa e-mail}.',
      },
    ],
  },
  {
    type: 'regulamin',
    title: 'Regulamin',
    group: 'strony',
    fields: [
      { name: 'wlaczony', title: 'Regulamin na stronie', kind: 'przelacznik', hint: 'Włącz dopiero po akceptacji tekstu przez prawnika i uzupełnieniu danych firmy.' },
      { name: 'tytul', title: 'Tytuł', kind: 'tekst' },
      { name: 'seoTytul', title: 'Tytuł dla wyszukiwarek', kind: 'tekst' },
      {
        name: 'tresc',
        title: 'Treść',
        kind: 'tresc',
        hint: 'Szkic do sprawdzenia przez prawnika. Zasady odwołania i zwrotu zmieniaj razem z ustawieniami w Cal.com i Stripe.',
      },
    ],
  },
  {
    type: 'strona404',
    title: 'Strona 404',
    group: 'strony',
    fields: [nadtytul, naglowek, { name: 'opis', title: 'Opis', kind: 'akapit' }],
  },

  // Shared data.
  {
    type: 'daneKontaktowe',
    title: 'Dane kontaktowe',
    group: 'dane',
    fields: [
      { name: 'telefon', title: 'Telefon', kind: 'tekst', hint: 'Tak, jak ma się wyświetlać. Link do dzwonienia powstaje sam.' },
      {
        name: 'email',
        title: 'E-mail',
        kind: 'tekst',
        email: true,
        hint: 'Na ten adres przychodzą wiadomości z formularza. Nowy adres trzeba najpierw potwierdzić w Cloudflare (poproś o dodanie go i kliknij link z e-maila) – do tego czasu wysyłanie z formularza się nie uda.',
      },
      {
        name: 'instagram',
        title: 'Instagram',
        kind: 'obiekt',
        fields: [
          { name: 'nazwa', title: 'Nazwa', kind: 'tekst', hint: 'Na przykład „@psychologowanko”.' },
          { name: 'adres', title: 'Adres', kind: 'adres', https: true },
        ],
      },
      {
        name: 'znanyLekarz',
        title: 'ZnanyLekarz',
        kind: 'obiekt',
        fields: [
          { name: 'profil', title: 'Profil', kind: 'adres', https: true },
          { name: 'opinie', title: 'Opinie', kind: 'adres', https: true },
        ],
      },
      {
        name: 'gabinet1',
        title: 'Gabinet 1',
        kind: 'obiekt',
        hint: 'Główny adres.',
        fields: [{ name: 'nazwa', title: 'Nazwa', kind: 'tekst', optional: true }, ...address],
      },
      {
        name: 'gabinet2',
        title: 'Gabinet 2',
        kind: 'obiekt',
        fields: [{ name: 'nazwa', title: 'Nazwa', kind: 'tekst' }, ...address],
      },
      { name: 'odRoku', title: 'Pracuję od roku', kind: 'liczba', min: 1990, max: 2100, hint: 'Trafia do tekstów w miejsce znacznika {od roku}.' },
      { name: 'dlugoscSesji', title: 'Długość sesji', kind: 'tekst', hint: 'Na przykład „50 minut”. Trafia w miejsce znacznika {długość sesji}.' },
      {
        name: 'daneFirmy',
        title: 'Dane firmy',
        kind: 'obiekt',
        optional: true,
        hint: 'Pokazują się w stopce i na stronie regulaminu, gdy są uzupełnione.',
        fields: [
          { name: 'nazwa', title: 'Nazwa firmy', kind: 'tekst' },
          { name: 'adres', title: 'Adres', kind: 'tekst', hint: 'Na przykład „ul. Fryderyka Chopina 12/3, 20-026 Lublin”.' },
          { name: 'nip', title: 'NIP', kind: 'tekst' },
          { name: 'regon', title: 'REGON', kind: 'tekst', optional: true },
        ],
      },
    ],
  },
  {
    type: 'opinie',
    title: 'Opinie',
    group: 'dane',
    fields: [
      {
        name: 'opinie',
        title: 'Opinie',
        kind: 'lista',
        min: 1,
        item: {
          title: 'Opinia',
          fields: [
            { name: 'tresc', title: 'Treść', kind: 'akapit', hint: 'Słowo w słowo, w cudzysłowie „…”.' },
            { name: 'data', title: 'Data', kind: 'data' },
          ],
        },
      },
    ],
  },
  {
    type: 'kwestionariusze',
    title: 'Kwestionariusze',
    group: 'dane',
    fields: [
      {
        name: 'kwestionariusze',
        title: 'Kwestionariusze',
        kind: 'lista',
        min: 1,
        unique: 'identyfikator',
        item: {
          title: 'Kwestionariusz',
          fields: [
            { name: 'skrot', title: 'Skrót', kind: 'tekst' },
            { name: 'identyfikator', title: 'Identyfikator', kind: 'id', from: 'skrot', hint: 'Nazwa pliku PDF i adres karty na stronie, na przykład „asrs”.' },
            { name: 'pelnaNazwa', title: 'Pełna nazwa', kind: 'tekst' },
            { name: 'temat', title: 'Temat (filtr na stronie)', kind: 'temat' },
            { name: 'zakres', title: 'Zakres', kind: 'tekst' },
            { name: 'opis', title: 'Opis', kind: 'akapit' },
            { name: 'autorzy', title: 'Autorzy', kind: 'tekst' },
            { name: 'coZawieraPdf', title: 'Co zawiera PDF', kind: 'tekst', hint: 'Na przykład „Pytania i punktacja”.' },
            { name: 'plikPdf', title: 'Plik PDF do pobrania', kind: 'pdf', hint: 'Tylko PDF, do 25 MB.' },
            {
              name: 'linki',
              title: 'Linki do źródła (opcjonalnie)',
              kind: 'lista',
              min: 0,
              optional: true,
              item: {
                title: 'Link',
                fields: [
                  { name: 'tekst', title: 'Tekst', kind: 'tekst' },
                  { name: 'adres', title: 'Adres', kind: 'adres', https: true },
                ],
              },
            },
          ],
        },
      },
      { name: 'kartyPunktacji', title: 'Karty punktacji (PDF)', kind: 'pdf', hint: 'Jeden plik ze wszystkimi kartami. Tylko PDF, do 25 MB.' },
    ],
  },
  {
    type: 'pytaniaFaq',
    title: 'Pytania FAQ',
    group: 'dane',
    fields: [
      {
        name: 'pytania',
        title: 'Pytania',
        kind: 'lista',
        min: 1,
        item: {
          title: 'Pytanie',
          fields: [
            { name: 'pytanie', title: 'Pytanie', kind: 'tekst' },
            { name: 'odpowiedz', title: 'Odpowiedź', kind: 'opis' },
          ],
        },
      },
    ],
  },
  {
    type: 'ustawieniaSeo',
    title: 'Ustawienia SEO',
    group: 'dane',
    fields: [
      {
        name: 'stronaGlowna',
        title: 'Strona główna',
        kind: 'obiekt',
        fields: [
          { name: 'tytul', title: 'Tytuł', kind: 'tekst' },
          { name: 'opis', title: 'Opis', kind: 'akapit' },
          { name: 'tytulUdostepniania', title: 'Tytuł do udostępniania', kind: 'tekst' },
          { name: 'opisUdostepniania', title: 'Opis do udostępniania', kind: 'akapit' },
        ],
      },
      {
        name: 'dlaPacjenta',
        title: 'Dla pacjenta',
        kind: 'obiekt',
        fields: [
          { name: 'tytul', title: 'Tytuł', kind: 'tekst' },
          { name: 'opis', title: 'Opis', kind: 'akapit' },
        ],
      },
      { name: 'prywatnosc', title: 'Polityka prywatności', kind: 'obiekt', fields: [{ name: 'tytul', title: 'Tytuł', kind: 'tekst' }] },
      { name: 'strona404', title: 'Strona 404', kind: 'obiekt', fields: [{ name: 'tytul', title: 'Tytuł', kind: 'tekst' }] },
      { name: 'opisObrazka', title: 'Opis obrazka do udostępniania', kind: 'tekst' },
      {
        name: 'daneWyszukiwarek',
        title: 'Dane dla wyszukiwarek',
        kind: 'obiekt',
        hint: 'Trzecia usługa powstaje sama z nagłówka sekcji Diagnoza ADHD i liczby spotkań.',
        fields: [
          { name: 'zawod', title: 'Zawód', kind: 'tekst' },
          { name: 'uczelnia', title: 'Uczelnia', kind: 'tekst' },
          { name: 'towarzystwo', title: 'Towarzystwo', kind: 'tekst' },
          { name: 'usluga1', title: 'Usługa 1', kind: 'tekst' },
          { name: 'usluga2', title: 'Usługa 2', kind: 'tekst' },
        ],
      },
    ],
  },
] as const satisfies readonly DocumentDef[];

export type DocumentType = (typeof documents)[number]['type'];

/** The fixed document types in Studio order. */
export const documentTypes: readonly DocumentType[] = documents.map((d) => d.type);

// ---- Optional switches -------------------------------------------------------------------

/** An optional switch and what the site does while it is missing. */
export type OptionalSwitch = { readonly document: string; readonly field: string; readonly whenMissing: boolean };

/** Every optional switch of the fixed documents, in Studio order. The booking chain's switches are required, so not listed. */
export function optionalSwitches(): OptionalSwitch[] {
  return documents.flatMap((document) =>
    (document.fields as readonly Field[]).flatMap((field) =>
      field.kind === 'przelacznik' && field.optional ? [{ document: document.type, field: field.name, whenMissing: field.whenMissing ?? false }] : [],
    ),
  );
}

/** One document's patch: the switches to set, each only where the document does not hold it yet. */
export type SwitchPatch = { readonly id: string; readonly setIfMissing: Readonly<Record<string, boolean>> };

/**
 * The patches of the one-time script (studio/scripts/set-switches.ts): one per document, each switch
 * at its missing value. A fixed document's id equals its type. Pure, so tests need no Sanity client.
 */
export function switchPatches(switches: readonly OptionalSwitch[] = optionalSwitches()): SwitchPatch[] {
  const patches: { id: string; setIfMissing: Record<string, boolean> }[] = [];
  for (const { document, field, whenMissing } of switches) {
    let patch = patches.find((p) => p.id === document);
    if (!patch) {
      patch = { id: document, setIfMissing: {} };
      patches.push(patch);
    }
    patch.setIfMissing[field] = whenMissing;
  }
  return patches;
}

// ---- Collections, in Studio order --------------------------------------------------------

export const collections = [
  {
    type: 'artykul',
    title: 'Artykuły',
    fields: [
      { name: 'tytul', title: 'Tytuł', kind: 'tekst' },
      {
        name: 'adres',
        title: 'Adres strony',
        kind: 'id',
        from: 'tytul',
        hint: 'Część adresu po /artykuly/. Po publikacji lepiej go nie zmieniać – stare linki przestaną działać.',
      },
      { name: 'data', title: 'Data', kind: 'data', hint: 'Pokazuje się przy artykule i ustala kolejność na liście.' },
      { name: 'tematy', title: 'Tematy', kind: 'tematy', hint: 'Wybierz z listy „Tematy artykułów”. Artykuł może mieć kilka tematów.' },
      { name: 'okladka', title: 'Okładka', kind: 'obraz', hint: 'Zdjęcie JPG lub PNG, najlepiej poziome. Strona sama je przytnie i zmniejszy.' },
      { name: 'opisOkladki', title: 'Opis okładki', kind: 'tekst', hint: 'Jedno zdanie o tym, co widać na zdjęciu – dla osób korzystających z czytników ekranu.' },
      { name: 'wstep', title: 'Wstęp', kind: 'akapit', hint: '2–3 zdania. Pokazują się na liście artykułów i w wynikach wyszukiwania.' },
      { name: 'tresc', title: 'Treść', kind: 'tresc' },
    ],
  },
  {
    type: 'tematArtykulu',
    title: 'Tematy artykułów',
    fields: [{ name: 'nazwa', title: 'Nazwa', kind: 'tekst' }],
  },
] as const satisfies readonly CollectionDef[];

export type CollectionType = (typeof collections)[number]['type'];

/** The collection types in Studio order. */
export const collectionTypes: readonly CollectionType[] = collections.map((c) => c.type);

/** Every type Natalia edits: the fixed documents, then the collections. */
export const contentTypes: readonly (DocumentType | CollectionType)[] = [...documentTypes, ...collectionTypes];

/**
 * The Studio's own document behind the "Opublikuj zmiany na stronie" button. A press writes it, and
 * its publish is the only one the webhook passes on, so one press starts one Deploy with every
 * change published before it. The build never reads it.
 */
export const publishType = 'publikacjaStrony';

/** Every type the webhook's `_type` filter lists: only the publish button's document. */
export const webhookTypes: readonly string[] = [publishType];
