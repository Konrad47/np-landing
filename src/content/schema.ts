// The build's check of the content: a zod schema made from the model, field by field. The build
// script parses the content with it before writing the generated file, so the pages never see
// content that breaks a rule. Run by Node's type stripping too: relative `.ts` imports, `import
// type` for types, erasable syntax only.

import { z } from 'zod';
import type { Block, Field, ImageFile, ListField, PdfFile, RichKind, Topic, ValueField, ValueKind } from './model.ts';
import {
  addressPattern,
  checkImageAsset,
  checkPdfAsset,
  checkTokens,
  collections,
  documents,
  emailMessage,
  emailPattern,
  findDuplicateIds,
  hasFirmDetails,
  httpsPattern,
  idPattern,
  isBlankBlocks,
  isBlankText,
  isReservedId,
  reservedIds,
  richRules,
  switchProblems,
  textKinds,
  topics,
} from './model.ts';

// ---- The Content type, read from the model -----------------------------------------------

type KindValue = {
  tekst: string;
  akapit: string;
  akcent: [Block];
  opis: Block[];
  wiersz: [Block];
  dokument: Block[];
  tresc: Block[];
  liczba: number;
  adres: string;
  pdf: PdfFile;
  id: string;
  data: string;
  temat: Topic;
  obraz: ImageFile;
  /** Topic names, in the order the article lists them. */
  tematy: string[];
  przelacznik: boolean;
};

type FieldValue<F> = F extends { kind: 'obiekt'; fields: infer Fs extends readonly Field[] }
  ? Fields<Fs>
  : F extends { kind: 'lista'; item: infer I }
    ? I extends ValueKind
      ? KindValue[I][]
      : I extends { fields: infer Fs extends readonly Field[] }
        ? Fields<Fs>[]
        : never
    : F extends { kind: infer K extends ValueKind }
      ? KindValue[K]
      : never;

type Flat<T> = { [K in keyof T]: T[K] } & {};

type Fields<Fs extends readonly Field[]> = Flat<
  { [F in Fs[number] as F extends { optional: true } ? never : F['name']]: FieldValue<F> } & {
    [F in Fs[number] as F extends { optional: true } ? F['name'] : never]?: FieldValue<F>;
  }
>;

type CollectionFields<T extends (typeof collections)[number]['type']> = Fields<Extract<(typeof collections)[number], { type: T }>['fields']>;

type ModelContent = { [D in (typeof documents)[number] as D['type']]: Fields<D['fields']> } & {
  articles: CollectionFields<'artykul'>[];
  articleTopics: CollectionFields<'tematArtykulu'>[];
};

/** Where the collections sit in the content, by collection type. */
const collectionKeys = { articles: 'artykul', articleTopics: 'tematArtykulu' } as const;

// ---- Rules for each kind -----------------------------------------------------------------

/** "missing" for an absent value, otherwise what the value should have been. */
const expected = (what: string) => (issue: { input: unknown }) => (issue.input === undefined ? 'is required but missing' : `must be ${what}`);

function withTokens<T extends z.ZodType<string | readonly Block[]>>(rule: T, path: string): T {
  return rule.superRefine((value, ctx) => {
    const problem = checkTokens(value, path);
    if (problem) ctx.addIssue({ code: 'custom', message: problem });
  }) as unknown as T;
}

const span = z.object({ _type: z.literal('span'), text: z.string(), marks: z.array(z.string()) });
const linkDef = z.object({
  _type: z.literal('link', { error: 'only links may be attached to text' }),
  _key: z.string().min(1),
  href: z.string().regex(addressPattern, 'a link must start with https://, mailto:, tel:, # or /'),
});

function richRule(kind: RichKind): z.ZodType<Block[]> {
  const rules = richRules[kind];
  const block = z
    .object({
      _type: z.literal('block'),
      style: z.enum(rules.styles, { error: `style must be one of: ${rules.styles.join(', ')}` }),
      children: z.array(span).min(1),
      markDefs: z.array(linkDef),
      ...(rules.lists.length > 0
        ? {
            listItem: z.enum(rules.lists, { error: `a list must be one of: ${rules.lists.join(', ')}` }).optional(),
            level: z.literal(1, { error: 'only one list level (level 1) is allowed' }).optional(),
          }
        : { listItem: z.undefined({ error: 'lists are not allowed' }).optional() }),
    })
    .superRefine((value, ctx) => {
      if (!rules.link && value.markDefs.length > 0) ctx.addIssue({ code: 'custom', message: 'links are not allowed here' });
      const decorators: readonly string[] = rules.decorators;
      const links = rules.link ? value.markDefs.map((def) => def._key) : [];
      for (const mark of value.children.flatMap((child) => child.marks)) {
        if (!decorators.includes(mark) && !links.includes(mark)) ctx.addIssue({ code: 'custom', message: `mark "${mark}" is not allowed here` });
      }
    });
  const blocks = rules.single ? z.tuple([block], { error: expected('exactly one block') }) : z.array(block, { error: expected('a list of blocks') }).min(1, 'needs at least one block');
  return blocks.superRefine((value, ctx) => {
    if (isBlankBlocks(value)) ctx.addIssue({ code: 'custom', message: 'required text is empty' });
  }) as unknown as z.ZodType<Block[]>;
}

function valueRule(field: ValueField): z.ZodType {
  const { kind, min, max } = field;
  switch (kind) {
    case 'tekst':
    case 'akapit': {
      // Trimmed, as the page shows it; refused when nothing is left.
      const text = z
        .string({ error: expected('text') })
        .trim()
        .refine((value) => !isBlankText(value), 'required text is empty');
      // The Studio refuses the same value with the same message.
      return field.email ? text.refine((value) => isBlankText(value) || emailPattern.test(value), emailMessage) : text;
    }
    case 'akcent':
    case 'opis':
    case 'wiersz':
    case 'dokument':
    case 'tresc':
      return richRule(kind);
    case 'liczba': {
      let rule = z.number({ error: expected('a number') }).int('must be a whole number');
      if (min !== undefined) rule = rule.min(min, `must be at least ${min}`);
      if (max !== undefined) rule = rule.max(max, `must be at most ${max}`);
      return rule;
    }
    case 'adres':
      return field.https
        ? z.string({ error: expected('an address') }).regex(httpsPattern, 'must start with https://')
        : z.string({ error: expected('an address') }).regex(addressPattern, 'must start with https://, mailto:, tel:, # or /');
    case 'pdf':
      return z
        .object({ url: z.string().min(1), mimeType: z.string().optional(), size: z.number().int().nonnegative().optional() }, { error: expected('an uploaded PDF') })
        .superRefine((value, ctx) => {
          const problem = checkPdfAsset(value);
          if (problem) ctx.addIssue({ code: 'custom', message: problem });
        });
    case 'id':
      return z
        .string({ error: expected('an id') })
        .regex(idPattern, 'must be lowercase letters and digits, joined by single hyphens')
        .refine((value) => !isReservedId(value), `must not be ${reservedIds.map((id) => `"${id}"`).join(' or ')}: that PDF name is kept for the scoring cards`);
    case 'data':
      return z.iso.date({ error: expected('a date such as 2025-12-03') });
    case 'temat':
      return z.enum(topics, { error: `must be one of: ${topics.join(', ')}` });
    case 'obraz':
      return z
        .object({ url: z.string().min(1), mimeType: z.string().optional() }, { error: expected('an uploaded image') })
        .superRefine((value, ctx) => {
          const problem = checkImageAsset(value);
          if (problem) ctx.addIssue({ code: 'custom', message: problem });
        });
    case 'tematy':
      return z
        .array(z.string({ error: expected('a topic name') }).min(1, 'a topic name is empty'), { error: expected('a list of topics') })
        .min(1, 'needs at least 1 topic')
        .superRefine((names, ctx) => {
          const repeated = findDuplicateIds(names);
          if (repeated.length > 0) ctx.addIssue({ code: 'custom', message: `topic repeated: ${repeated.join(', ')}` });
        });
    case 'przelacznik':
      return z.boolean({ error: expected('on or off (true or false)') });
  }
}

function listRule(field: ListField, path: string): z.ZodType {
  const item = typeof field.item === 'string' ? valueRule({ name: field.name, title: field.title, kind: field.item }) : objectRule(field.item.fields, path);
  const tokenKind = typeof field.item === 'string' && (textKinds as readonly string[]).includes(field.item);
  const list = z.array(tokenKind ? withTokens(item as z.ZodType<string>, path) : item, { error: expected('a list') }).min(field.min, `needs at least ${field.min} item(s)`);
  const { unique } = field;
  if (!unique) return list;
  return list.superRefine((items, ctx) => {
    const repeated = findDuplicateIds(items.map((i) => (i as Record<string, string | undefined>)[unique]));
    if (repeated.length > 0) ctx.addIssue({ code: 'custom', message: `${unique} repeated: ${repeated.join(', ')}` });
  });
}

function fieldRule(field: Field, path: string): z.ZodType {
  let rule: z.ZodType;
  if (field.kind === 'obiekt') rule = objectRule(field.fields, path);
  else if (field.kind === 'lista') rule = listRule(field, path);
  else if ((textKinds as readonly string[]).includes(field.kind)) rule = withTokens(valueRule(field) as z.ZodType<string | Block[]>, path);
  else rule = valueRule(field);
  return field.optional ? rule.optional() : rule;
}

function objectRule(fields: readonly Field[], path: string): z.ZodType {
  return z.object(Object.fromEntries(fields.map((f) => [f.name, fieldRule(f, `${path}.${f.name}`)])), { error: expected('a set of fields') });
}

/**
 * The schema of all content: one object per fixed document type, as the model lists them, and one
 * list per collection (`articles`, `articleTopics`), empty when absent. Token paths in a collection
 * start with its type, for example `artykul.tresc`.
 */
export const contentSchema = z.object({
  ...Object.fromEntries(documents.map((d) => [d.type, objectRule(d.fields, d.type)])),
  ...Object.fromEntries(
    Object.entries(collectionKeys).map(([key, type]) => [
      key,
      z.array(objectRule(collections.find((c) => c.type === type)?.fields ?? [], type), { error: expected('a list of documents') }).default([]),
    ]),
  ),
}) as unknown as z.ZodType<ModelContent>;

export type Content = z.infer<typeof contentSchema>;

/**
 * An article's cover once the build has cut it into the site's own files (`/img/artykuly/…`): the
 * WebP files cropped to 16:10, narrowest first, the size of the widest, and the 1200×630 JPEG for
 * sharing. The generated file holds this in place of the uploaded image.
 */
export type Cover = {
  files: { width: number; file: string }[];
  width: number;
  height: number;
  sharing: { file: string; width: number; height: number };
};

// ---- Errors that name the document, the field and the rule ---------------------------------

/** The Studio titles along a path, for example `Kwestionariusze › Identyfikator`. */
function titlesOf(path: readonly PropertyKey[]): string {
  const titles: string[] = [];
  const [first] = path;
  const collectionType = typeof first === 'string' && Object.hasOwn(collectionKeys, first) ? collectionKeys[first as keyof typeof collectionKeys] : undefined;
  let fields: readonly Field[] | undefined = (collectionType ? collections.find((c) => c.type === collectionType) : documents.find((d) => d.type === path[0]))?.fields;
  for (const key of path.slice(1)) {
    if (typeof key === 'number') continue;
    const field: Field | undefined = fields?.find((f) => f.name === key);
    if (!field) break;
    titles.push(field.title);
    fields = field.kind === 'obiekt' ? field.fields : field.kind === 'lista' && typeof field.item !== 'string' ? field.item.fields : undefined;
  }
  return titles.join(' › ');
}

/** What each collection's items are called in a problem, by content key. */
const itemNouns = { articles: 'article', articleTopics: 'topic' } as const;

/** A trimmed, non-empty text, or undefined. */
const named = (value: unknown) => (typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined);

/**
 * How a problem names a collection item: an article by its address, then its title, then its place
 * in the list; a topic by its name, then its place. Never by array index.
 */
function itemLabel(key: keyof typeof collectionKeys, index: number, input: unknown): string {
  const item = (input as Record<string, unknown[] | undefined> | undefined)?.[key]?.[index] as Record<string, unknown> | undefined;
  const name = key === 'articles' ? (named(item?.adres) ?? named(item?.tytul)) : named(item?.nazwa);
  return name ? `${itemNouns[key]} "${name}"` : `${itemNouns[key]} no. ${index + 1}`;
}

/**
 * One line for one problem: `document "x", field "a.b[2].c" (Titles): rule`. A problem in a
 * collection names the item instead, read from `input`: `article "adres", field "tresc" (Treść): rule`.
 */
export function describeIssue(issue: { path: readonly PropertyKey[]; message: string }, input?: unknown): string {
  const [document, ...rest] = issue.path;
  if (document === undefined) return `content: ${issue.message}`;
  const [index] = rest;
  const inCollection = typeof document === 'string' && Object.hasOwn(collectionKeys, document) && typeof index === 'number';
  const owner = inCollection ? itemLabel(document as keyof typeof collectionKeys, index, input) : `document "${String(document)}"`;
  const fieldPath = inCollection ? rest.slice(1) : rest;
  if (fieldPath.length === 0) return `${owner}: ${issue.message}`;
  const field = fieldPath.map((key, i) => (typeof key === 'number' ? `[${key}]` : `${i > 0 ? '.' : ''}${String(key)}`)).join('');
  const titles = titlesOf(issue.path);
  return `${owner}, field "${field}"${titles ? ` (${titles})` : ''}: ${issue.message}`;
}

/**
 * What the build puts in an article's topics in place of a reference that no published topic has,
 * followed by the reference's id. It is a string, so the schema still reads the topics as names, and
 * `collectionProblems` refuses it, naming the article and the id.
 */
export const missingTopicPrefix = 'missing-topic:';

/**
 * The problems that span documents, each named by the article or topic: a repeated address, a
 * repeated topic name, and an article topic that the topic list does not hold. Tokens in articles are
 * checked by the schema itself, field by field.
 */
export function collectionProblems(content: Pick<Content, 'articles' | 'articleTopics'>): string[] {
  const problems: string[] = [];
  const at = (key: keyof typeof collectionKeys, index: number, field: string, message: string) =>
    problems.push(describeIssue({ path: [key, index, field], message }, content));

  for (const adres of findDuplicateIds(content.articles.map((a) => a.adres))) {
    at('articles', content.articles.findIndex((a) => a.adres === adres), 'adres', 'another article has the same address; each article needs its own');
  }
  const names = content.articleTopics.map((t) => t.nazwa);
  for (const nazwa of findDuplicateIds(names)) {
    at('articleTopics', names.indexOf(nazwa), 'nazwa', 'another topic has the same name; each topic needs its own');
  }
  content.articles.forEach((article, index) => {
    for (const name of article.tematy) {
      if (names.includes(name)) continue;
      const message = name.startsWith(missingTopicPrefix)
        ? `no published topic has the id "${name.slice(missingTopicPrefix.length)}"; publish it or remove it from the article`
        : `no topic named "${name}" in Tematy artykułów`;
      at('articles', index, 'tematy', message);
    }
  });
  return problems;
}

/**
 * The booking chain's problems (Regulamin, Kalendarz and its link), each named by its document and
 * field, with the Polish message the Studio shows on that field.
 */
function bookingChainProblems(content: Pick<Content, 'kalendarzRezerwacji' | 'regulamin' | 'daneKontaktowe'>): string[] {
  const state = {
    kalendarzOn: content.kalendarzRezerwacji.wlaczony,
    regulaminOn: content.regulamin.wlaczony,
    firmDetails: hasFirmDetails(content.daneKontaktowe.daneFirmy),
    ...(content.kalendarzRezerwacji.linkDoRezerwacji === undefined ? {} : { link: content.kalendarzRezerwacji.linkDoRezerwacji }),
  };
  return switchProblems(state).map(({ document, field, message }) => describeIssue({ path: [document, field], message }));
}

/** The content, checked; otherwise throws an error that names the first problem. */
export function parseContent(data: unknown): Content {
  const result = contentSchema.safeParse(data);
  const problems = result.success
    ? [...collectionProblems(result.data), ...bookingChainProblems(result.data)]
    : result.error.issues.map((issue) => describeIssue(issue, data));
  if (result.success && problems.length === 0) return result.data;
  const more = problems.length - 1;
  throw new Error(`Content check failed: ${problems[0] ?? 'unknown problem'}${more > 0 ? ` (and ${more} more)` : ''}`);
}
