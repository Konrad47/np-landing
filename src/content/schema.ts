// The build's check of the content: a zod schema made from the model, field by field. The build
// script parses the content with it before writing the generated file, so the pages never see
// content that breaks a rule. Run by Node's type stripping too: relative `.ts` imports, `import
// type` for types, erasable syntax only.

import { z } from 'zod';
import type { Block, Field, ListField, PdfFile, RichKind, Topic, ValueField, ValueKind } from './model.ts';
import {
  addressPattern,
  checkPdfAsset,
  checkTokens,
  documents,
  findDuplicateIds,
  httpsPattern,
  idPattern,
  isBlankBlocks,
  isBlankText,
  isReservedId,
  reservedIds,
  richRules,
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
  liczba: number;
  adres: string;
  pdf: PdfFile;
  id: string;
  data: string;
  temat: Topic;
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

type ModelContent = { [D in (typeof documents)[number] as D['type']]: Fields<D['fields']> };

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
      listItem: z.undefined({ error: 'lists are not allowed' }).optional(),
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
    case 'akapit':
      // Trimmed, as the page shows it; refused when nothing is left.
      return z
        .string({ error: expected('text') })
        .trim()
        .refine((value) => !isBlankText(value), 'required text is empty');
    case 'akcent':
    case 'opis':
    case 'wiersz':
    case 'dokument':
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

/** The schema of all content: one object per document type, as the model lists them. */
export const contentSchema = z.object(
  Object.fromEntries(documents.map((d) => [d.type, objectRule(d.fields, d.type)])),
) as unknown as z.ZodType<ModelContent>;

export type Content = z.infer<typeof contentSchema>;

// ---- Errors that name the document, the field and the rule ---------------------------------

/** The Studio titles along a path, for example `Kwestionariusze › Identyfikator`. */
function titlesOf(path: readonly PropertyKey[]): string {
  const titles: string[] = [];
  let fields: readonly Field[] | undefined = documents.find((d) => d.type === path[0])?.fields;
  for (const key of path.slice(1)) {
    if (typeof key === 'number') continue;
    const field: Field | undefined = fields?.find((f) => f.name === key);
    if (!field) break;
    titles.push(field.title);
    fields = field.kind === 'obiekt' ? field.fields : field.kind === 'lista' && typeof field.item !== 'string' ? field.item.fields : undefined;
  }
  return titles.join(' › ');
}

/** One line for one problem: `document "x", field "a.b[2].c" (Titles): rule`. */
export function describeIssue(issue: { path: readonly PropertyKey[]; message: string }): string {
  const [document, ...rest] = issue.path;
  if (document === undefined) return `content: ${issue.message}`;
  if (rest.length === 0) return `document "${String(document)}": ${issue.message}`;
  const field = rest.map((key, i) => (typeof key === 'number' ? `[${key}]` : `${i > 0 ? '.' : ''}${String(key)}`)).join('');
  const titles = titlesOf(issue.path);
  return `document "${String(document)}", field "${field}"${titles ? ` (${titles})` : ''}: ${issue.message}`;
}

/** The content, checked; otherwise throws an error that names the first problem. */
export function parseContent(data: unknown): Content {
  const result = contentSchema.safeParse(data);
  if (result.success) return result.data;
  const first = result.error.issues[0];
  const more = result.error.issues.length - 1;
  throw new Error(`Content check failed: ${first ? describeIssue(first) : 'unknown problem'}${more > 0 ? ` (and ${more} more)` : ''}`);
}
