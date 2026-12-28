// The Studio's schema, made from the content model in src/content/model.ts: one document type per
// model document and collection, one field per model field, with the same rules the build checks.
// Change the model, not this file, to add or rename a text.

import {
  defineArrayMember,
  defineField,
  defineType,
  getDraftId,
  getPublishedId,
  type ArrayOfType,
  type FieldDefinition,
  type SlugifierFn,
  type SlugSourceFn,
  type ValidationContext,
} from 'sanity';
import { orderRankField } from '@sanity/orderable-document-list';
import {
  addressPattern,
  checkImageAsset,
  checkPdfAsset,
  checkTokens,
  collections,
  collectionTypes,
  documents,
  emailMessage,
  emailPattern,
  findDuplicateIds,
  hasFirmDetails,
  httpsPattern,
  idPattern,
  imageMimeTypes,
  isBlankBlocks,
  isBlankText,
  isReservedId,
  listTitles,
  markTitles,
  parseBookingLink,
  pdfMimeType,
  publishType,
  richRules,
  switchProblems,
  topics,
  type CollectionType,
  type Field,
  type ListField,
  type ListItem,
  type RichKind,
  type TokenBlock,
  type ValueField,
} from '../../src/content/model.ts';
import { polishDate } from '../../src/content/shared.ts';

/** The API version the file rules read asset details with. */
const apiVersion = '2025-06-01';

const addressHint = 'Adres musi zaczynać się od https://, mailto:, tel:, # albo /.';
const httpsHint = 'Adres musi zaczynać się od https://.';

// ---- Rules -------------------------------------------------------------------------------

const blankHint = 'Pole nie może być puste ani zawierać samych spacji.';

/**
 * The model's checks of a text field, as the build makes them: not blank (`required()` lets
 * spaces and empty paragraphs through), and only known tokens. `path` is the document type and
 * field names joined by dots.
 */
const textRule = (path: string) => (value: unknown) => {
  if (typeof value === 'string') return isBlankText(value) ? blankHint : (checkTokens(value, path) ?? true);
  if (Array.isArray(value)) return isBlankBlocks(value as TokenBlock[]) ? blankHint : (checkTokens(value as TokenBlock[], path) ?? true);
  return true;
};

/** An `id` the build accepts: the model's pattern, and not a name kept for another file. */
const idRule = (value: { current?: string } | undefined) => {
  const id = value?.current;
  if (!id) return true;
  if (!idPattern.test(id)) return 'Tylko małe litery bez polskich znaków, cyfry i pojedyncze myślniki.';
  if (isReservedId(id)) return `Identyfikator „${id}” jest zajęty: tak nazywa się plik z kartami punktacji. Wybierz inny.`;
  return true;
};

/** An e-mail address the build accepts: the model's pattern, checked on the trimmed text as the build checks it. */
const emailRule = (value: unknown) => (typeof value !== 'string' || isBlankText(value) || emailPattern.test(value.trim()) ? true : emailMessage);

const addressRule = (https: boolean) => (value: unknown) => {
  if (typeof value !== 'string' || value === '') return true;
  if (https) return httpsPattern.test(value) ? true : httpsHint;
  return addressPattern.test(value) ? true : addressHint;
};

/** An uploaded file must be a PDF of at most 25 MB; the asset's details are read from the dataset. */
async function pdfRule(value: { asset?: { _ref?: string } } | undefined, context: ValidationContext) {
  const ref = value?.asset?._ref;
  if (!ref) return true;
  const asset = await context.getClient({ apiVersion }).fetch<{ mimeType?: string; size?: number } | null>('*[_id == $ref][0]{mimeType, size}', { ref });
  return (asset && checkPdfAsset(asset)) ?? true;
}

/** An uploaded cover must be of a type the build can resize, with the build's own message. */
async function imageRule(value: { asset?: { _ref?: string } } | undefined, context: ValidationContext) {
  const ref = value?.asset?._ref;
  if (!ref) return true;
  const asset = await context.getClient({ apiVersion }).fetch<{ mimeType?: string } | null>('*[_id == $ref][0]{mimeType}', { ref });
  return (asset && checkImageAsset(asset)) ?? true;
}

/**
 * Every topic an article holds must be published: the build reads published documents only and
 * refuses an article whose topic it cannot find. A draft-only topic is named by its draft's name.
 */
async function publishedTopicsRule(value: { _ref?: string }[] | undefined, context: ValidationContext) {
  const ids = [...new Set((value ?? []).map((reference) => reference?._ref).filter((id): id is string => typeof id === 'string'))];
  if (ids.length === 0) return true;
  const drafts = ids.map((id) => getDraftId(id));
  const found = await context.getClient({ apiVersion }).fetch<{ _id: string; nazwa?: string }[]>('*[_id in $ids || _id in $drafts]{_id, nazwa}', { ids, drafts });
  const missing = ids.filter((id) => !found.some((topic) => topic._id === id));
  if (missing.length === 0) return true;
  const names = missing.map((id) => `„${found.find((topic) => topic._id === getDraftId(id))?.nazwa?.trim() || id}”`);
  return missing.length === 1
    ? `Temat ${names[0]} nie jest jeszcze opublikowany. Najpierw opublikuj temat.`
    : `Tematy ${names.join(', ')} nie są jeszcze opublikowane. Najpierw opublikuj te tematy.`;
}

/** A topic's name no other topic has, trimmed and compared exactly, as the build compares them. */
async function uniqueTopicNameRule(value: unknown, context: ValidationContext) {
  const name = typeof value === 'string' ? value.trim() : '';
  const own = context.document?._id;
  if (name === '' || !own) return true;
  const publishedId = getPublishedId(own);
  const others = await context
    .getClient({ apiVersion })
    .fetch<(string | null)[]>("*[_type == 'tematArtykulu' && !(_id in [$draftId, $publishedId])].nazwa", { draftId: getDraftId(publishedId), publishedId });
  return others.some((other) => typeof other === 'string' && other.trim() === name) ? 'Temat o tej nazwie już istnieje.' : true;
}

/** The bad-link message of the booking chain, for a link Natalia is typing. */
const bookingLinkRule = (value: unknown) => {
  if (typeof value !== 'string' || value === '' || parseBookingLink(value)) return true;
  return switchProblems({ kalendarzOn: false, link: value, regulaminOn: false, firmDetails: false })[0]?.message ?? true;
};

/**
 * The fields whose change can break the booking chain, each checked against the other published
 * documents. Exported so that a test pins it: no section or page switch belongs here.
 */
export const chainPaths: readonly string[] = ['kalendarzRezerwacji.wlaczony', 'regulamin.wlaczony', 'daneKontaktowe.daneFirmy'];

type ChainDocument = { _id: string; wlaczony?: unknown; linkDoRezerwacji?: unknown; daneFirmy?: unknown };

/**
 * The booking chain as the build checks it, with the edited document in place of its published
 * version: the problems `switchProblems` names on this field, the reverse moves included.
 */
async function chainRule(path: string, context: ValidationContext) {
  const own = context.document;
  if (!own) return true;
  const [document = '', field = ''] = path.split('.');
  const published = await context
    .getClient({ apiVersion })
    .fetch<ChainDocument[]>('*[_id in ["kalendarzRezerwacji", "regulamin", "daneKontaktowe"]]{_id, wlaczony, linkDoRezerwacji, daneFirmy}');
  const read = (id: string): Partial<ChainDocument> => (id === document ? (own as Partial<ChainDocument>) : (published.find((d) => d._id === id) ?? {}));
  const kalendarz = read('kalendarzRezerwacji');
  const link = kalendarz.linkDoRezerwacji;
  const problems = switchProblems(
    {
      kalendarzOn: kalendarz.wlaczony === true,
      regulaminOn: read('regulamin').wlaczony === true,
      firmDetails: hasFirmDetails(read('daneKontaktowe').daneFirmy),
      ...(typeof link === 'string' ? { link } : {}),
    },
    { document, field },
  ).filter((problem) => problem.document === document && problem.field === field);
  return problems.length === 0 ? true : problems.map((problem) => problem.message).join(' ');
}

/** "BSL-23" → "bsl-23", "Łódź" → "lodz": the form `idPattern` accepts. */
const slugify: SlugifierFn = (source) =>
  source
    .toLowerCase()
    .replaceAll('ł', 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** A slug made from a sibling field of the same list item. */
const fromSibling =
  (name: string): SlugSourceFn =>
  (_document, { parent }) => {
    const value = (parent as Record<string, unknown> | undefined)?.[name];
    return typeof value === 'string' ? value : '';
  };

// ---- Formatted text ----------------------------------------------------------------------

const linkAnnotation = defineArrayMember({
  name: 'link',
  type: 'object',
  title: markTitles.link,
  fields: [
    defineField({
      name: 'href',
      type: 'string',
      title: 'Adres',
      description: 'Na przykład https://…, mailto:…, tel:… albo #kontakt.',
      validation: (rule) => [rule.required(), rule.custom(addressRule(false))],
    }),
  ],
});

/** A block with only the styles, lists, marks and links the kind allows. */
function blockMember(kind: RichKind) {
  const rules = richRules[kind];
  const lists: readonly (keyof typeof listTitles)[] = rules.lists;
  // An article's headings sit under its title, so Natalia sees them as subheadings.
  const heading = kind === 'tresc' ? 'Śródtytuł' : 'Nagłówek';
  return defineArrayMember({
    type: 'block',
    styles: rules.styles.map((value) => ({ title: value === 'h2' ? heading : 'Akapit', value })),
    lists: lists.map((value) => ({ title: listTitles[value], value })),
    marks: {
      decorators: rules.decorators.map((value) => ({ title: markTitles[value], value })),
      annotations: rules.link ? [linkAnnotation] : [],
    },
  });
}

// ---- Fields ------------------------------------------------------------------------------

function valueField(field: ValueField, path: string): FieldDefinition {
  const base = { name: field.name, title: field.title, description: field.hint };
  const required = !field.optional;
  switch (field.kind) {
    case 'tekst':
      return defineField({
        ...base,
        type: 'string',
        validation: (rule) => [
          required ? rule.required() : rule,
          rule.custom(textRule(path)),
          ...(field.email ? [rule.custom(emailRule)] : []),
          // The build refuses two topics with one name.
          ...(path === 'tematArtykulu.nazwa' ? [rule.custom(uniqueTopicNameRule)] : []),
        ],
      });
    case 'akapit':
      return defineField({ ...base, type: 'text', rows: 3, validation: (rule) => [required ? rule.required() : rule, rule.custom(textRule(path))] });
    case 'akcent':
    case 'wiersz':
    case 'opis':
    case 'dokument':
    case 'tresc': {
      const kind = field.kind;
      return defineField({
        ...base,
        type: 'array',
        of: [blockMember(kind)],
        validation: (rule) => [
          required ? rule.required() : rule,
          ...(richRules[kind].single ? [rule.max(1).error('Tu mieści się jeden akapit.')] : []),
          rule.custom(textRule(path)),
        ],
      });
    }
    case 'liczba':
      return defineField({
        ...base,
        type: 'number',
        validation: (rule) => {
          let number = rule.integer();
          if (field.min !== undefined) number = number.min(field.min);
          if (field.max !== undefined) number = number.max(field.max);
          return required ? number.required() : number;
        },
      });
    case 'adres':
      return defineField({
        ...base,
        type: 'string',
        validation: (rule) => [
          required ? rule.required() : rule,
          rule.custom(addressRule(field.https === true)),
          ...(path === 'kalendarzRezerwacji.linkDoRezerwacji' ? [rule.custom(bookingLinkRule)] : []),
        ],
      });
    case 'pdf':
      return defineField({
        ...base,
        type: 'file',
        options: { accept: pdfMimeType },
        validation: (rule) => [required ? rule.required() : rule, rule.custom(pdfRule)],
      });
    case 'obraz':
      return defineField({
        ...base,
        type: 'image',
        options: { accept: imageMimeTypes.join(',') },
        validation: (rule) => [required ? rule.required() : rule, rule.custom(imageRule)],
      });
    case 'tematy':
      return defineField({
        ...base,
        type: 'array',
        // Strong references: Sanity refuses to delete a topic that an article uses. A topic is made
        // in its own list, where it is published, never from this field.
        of: [defineArrayMember({ type: 'reference', to: [{ type: 'tematArtykulu' }], options: { disableNew: true } })],
        validation: (rule) => [required ? rule.required().min(1).unique() : rule.unique(), rule.custom(publishedTopicsRule)],
      });
    case 'id': {
      // A document's own address keeps Sanity's default check, which compares the documents of the type.
      const documentAddress = collectionTypes.some((type) => path === `${type}.${field.name}`);
      return defineField({
        ...base,
        type: 'slug',
        options: documentAddress
          ? { source: field.from, slugify }
          : {
              source: field.from ? fromSibling(field.from) : undefined,
              slugify,
              // The list's own rule checks that ids differ; the default check would compare other documents.
              isUnique: () => true,
              disableArrayWarning: true,
            },
        validation: (rule) => [required ? rule.required() : rule, rule.custom(idRule)],
      });
    }
    case 'data':
      return defineField({ ...base, type: 'date', validation: (rule) => (required ? rule.required() : rule) });
    case 'temat':
      return defineField({
        ...base,
        type: 'string',
        options: { list: topics.map((topic) => ({ title: topic, value: topic })), layout: 'dropdown' },
        validation: (rule) => [
          required ? rule.required() : rule,
          rule.custom((value) => (value === undefined || (topics as readonly string[]).includes(value) ? true : 'Wybierz jeden z tematów z listy.')),
        ],
      });
    case 'przelacznik':
      return defineField({
        ...base,
        type: 'boolean',
        // An optional switch starts at what the site does while it is missing; a required one starts off.
        initialValue: field.whenMissing ?? false,
        options: { layout: 'switch' },
        validation: (rule) => [
          required ? rule.required() : rule,
          ...(chainPaths.includes(path) ? [rule.custom((_value: unknown, context: ValidationContext) => chainRule(path, context))] : []),
        ],
      });
    default: {
      const unknownKind: never = field.kind;
      throw new Error(`Nieobsługiwany rodzaj pola: ${String(unknownKind)}`);
    }
  }
}

/** The fields an item shows in its list row: the first text, and the next short value. */
function itemPreview(item: ListItem) {
  const titleField = item.fields.find((f) => f.kind === 'tekst' || f.kind === 'akapit');
  const subtitleField = item.fields.find((f) => f !== titleField && (f.kind === 'tekst' || f.kind === 'data' || f.kind === 'adres'));
  return { select: { title: titleField?.name ?? '_key', subtitle: subtitleField?.name ?? '' } };
}

function listMember(field: ListField, path: string): ArrayOfType {
  if (typeof field.item !== 'string') {
    return defineArrayMember({
      type: 'object',
      // The stored `_type` of an item, as the seed writes it.
      name: `${field.name}Item`,
      title: field.item.title,
      fields: field.item.fields.map((f) => toField(f, path)),
      preview: itemPreview(field.item),
    });
  }
  switch (field.item) {
    case 'tekst':
      return defineArrayMember({ type: 'string', validation: (rule) => [rule.required(), rule.custom(textRule(path))] });
    case 'akapit':
      return defineArrayMember({ type: 'text', rows: 3, validation: (rule) => [rule.required(), rule.custom(textRule(path))] });
    default:
      throw new Error(`Lista wartości rodzaju „${field.item}” nie jest obsługiwana w Studio.`);
  }
}

function listField(field: ListField, path: string): FieldDefinition {
  const unique = field.unique;
  const uniqueTitle = typeof field.item === 'string' ? undefined : field.item.fields.find((f) => f.name === unique)?.title;
  return defineField({
    name: field.name,
    title: field.title,
    description: field.hint,
    type: 'array',
    of: [listMember(field, path)],
    validation: (rule) => [
      ...(field.optional ? [] : [rule.required()]),
      ...(field.min > 0 ? [rule.min(field.min)] : []),
      ...(unique
        ? [
            rule.custom((items: unknown[] | undefined) => {
              const ids = (items ?? []).map((item) => {
                const value = (item as Record<string, unknown>)[unique];
                if (typeof value === 'string') return value;
                const current = (value as { current?: unknown } | undefined)?.current;
                return typeof current === 'string' ? current : undefined;
              });
              const repeated = findDuplicateIds(ids);
              return repeated.length === 0 ? true : `${uniqueTitle ?? 'Wartość'} powtarza się: ${repeated.join(', ')}. Każdy musi być inny.`;
            }),
          ]
        : []),
    ],
  });
}

/** One model field as a Studio field; `parent` is the path of what holds it. */
function toField(field: Field, parent: string): FieldDefinition {
  const path = `${parent}.${field.name}`;
  switch (field.kind) {
    case 'obiekt':
      return defineField({
        name: field.name,
        title: field.title,
        description: field.hint,
        type: 'object',
        options: { collapsible: false },
        fields: field.fields.map((f) => toField(f, path)),
        validation: (rule) => [
          field.optional ? rule : rule.required(),
          ...(chainPaths.includes(path) ? [rule.custom((_value: unknown, context: ValidationContext) => chainRule(path, context))] : []),
        ],
      });
    case 'lista':
      return listField(field, path);
    default:
      return valueField(field, path);
  }
}

// ---- Documents ---------------------------------------------------------------------------

const fixedTypes = documents.map((document) =>
  defineType({
    name: document.type,
    title: document.title,
    type: 'document',
    fields: document.fields.map((field) => toField(field, document.type)),
    preview: { prepare: () => ({ title: document.title }) },
  }),
);

/** How a collection's documents show in lists and reference fields. */
const collectionPreviews = {
  artykul: {
    select: { title: 'tytul', date: 'data' },
    prepare: ({ title, date }: { title?: string; date?: string }) => ({ title, subtitle: date ? polishDate(date) : undefined }),
  },
  tematArtykulu: { select: { title: 'nazwa' } },
} satisfies Record<CollectionType, object>;

const collectionSchemas = collections.map((collection) =>
  defineType({
    name: collection.type,
    title: collection.title,
    type: 'document',
    fields: [
      ...collection.fields.map((field) => toField(field, collection.type)),
      // The hidden place in the order Natalia drags the topics into.
      ...(collection.type === 'tematArtykulu' ? [orderRankField({ type: 'tematArtykulu' })] : []),
    ],
    preview: collectionPreviews[collection.type],
  }),
);

/** The document behind "Opublikuj zmiany na stronie": written only by its pane, never edited as a form. */
const publishSchema = defineType({
  name: publishType,
  title: 'Publikacja strony',
  type: 'document',
  fields: [defineField({ name: 'ostatniaPublikacja', title: 'Ostatnia publikacja strony', type: 'datetime', readOnly: true })],
});

export const schemaTypes = [...fixedTypes, ...collectionSchemas, publishSchema];
