// Formatted texts from Sanity as HTML, and the `{tokens}` in them filled in. Server code only: it
// runs while a page is prerendered, so @portabletext/react stays out of the browser's JavaScript.

import { PortableText, type PortableTextComponents } from '@portabletext/react';
import type { ReactNode } from 'react';
import type { Block, LinkDef, Span, TokenName } from '@/content/shared';

/** What each token stands for. `usługa e-mail` is needed only by the privacy text with the form. */
export type TokenValues = Readonly<Record<Exclude<TokenName, 'usługa e-mail'>, string> & Partial<Record<'usługa e-mail', string>>>;

/** A plain text with its tokens filled in. Here `{e-mail}` is the address as text, not a link. */
export function fillText(text: string, values: TokenValues): string {
  // The build has already refused any other `{…}` (checkTokens in the content model).
  return text.replace(/\{([^{}]*)\}/g, (_, name: TokenName) => {
    const value = values[name];
    if (value === undefined) throw new Error(`No value for the token {${name}}.`);
    return value;
  });
}

const emailKey = 'token-email';

/** Formatted blocks with their tokens filled in. Marks stay, and `{e-mail}` becomes a `mailto:` link. */
export function fillTokens(blocks: readonly Block[], values: TokenValues): Block[] {
  return blocks.map((block) => {
    let linked = false;
    const children = block.children.flatMap((span): Span[] => {
      const parts = span.text.split('{e-mail}').map((part): Span => ({ ...span, text: fillText(part, values) }));
      return parts
        .flatMap((part, index) => {
          if (index === 0) return [part];
          linked = true;
          return [{ ...span, text: values['e-mail'], marks: [...span.marks, emailKey] }, part];
        })
        .filter((part) => part.text !== '');
    });
    const email: LinkDef = { _type: 'link', _key: emailKey, href: `mailto:${values['e-mail']}` };
    return { ...block, children, markDefs: linked ? [...block.markDefs, email] : block.markDefs };
  });
}

const Plain = ({ children }: { children?: ReactNode }) => <>{children}</>;

// Only the accent, bold and links. The other marks the library knows are shown as plain text.
const marks: PortableTextComponents['marks'] = {
  link: ({ value, children }) => {
    const href: string = value.href;
    return (
      <a href={href} rel={href.startsWith('https:') ? 'noreferrer' : undefined}>
        {children}
      </a>
    );
  },
  code: Plain,
  underline: Plain,
  'strike-through': Plain,
};

type RichTextProps = {
  readonly blocks: readonly Block[];
  /** The class of every paragraph that has none of its own in `classNames`. */
  readonly className?: string;
  /** Classes by the block's position. */
  readonly classNames?: readonly (string | undefined)[];
};

/** Paragraphs, `h2` headings and, in an article, bullet and numbered lists. The tokens arrive filled, from content.ts. */
export function RichText({ blocks, className, classNames }: RichTextProps) {
  return (
    <PortableText
      value={[...blocks]}
      components={{
        marks,
        list: {
          bullet: ({ children }) => <ul>{children}</ul>,
          number: ({ children }) => <ol>{children}</ol>,
        },
        listItem: {
          bullet: ({ children }) => <li>{children}</li>,
          number: ({ children }) => <li>{children}</li>,
        },
        block: {
          normal: ({ children, index }) => <p className={classNames?.[index] ?? className}>{children}</p>,
          h2: ({ children }) => <h2>{children}</h2>,
        },
      }}
    />
  );
}

const joinedAccent = 'em-joined';

/**
 * An accent that starts or ends inside a word, as in "Arty*kuły*", gets its own mark. On phones a
 * page title puts its accent on a line of its own (globals.css); this accent stays in its word.
 */
function markJoinedAccents(block: Block): Block {
  const inWord = (left: Span | undefined, right: Span | undefined) =>
    left !== undefined && right !== undefined && /[\p{L}\p{N}]$/u.test(left.text) && /^[\p{L}\p{N}]/u.test(right.text);
  const children = block.children.map((span, index, all) => {
    if (!span.marks.includes('em')) return span;
    const before = all[index - 1];
    const after = all[index + 1];
    const joined = (!before?.marks.includes('em') && inWord(before, span)) || (!after?.marks.includes('em') && inWord(span, after));
    return joined ? { ...span, marks: span.marks.map((mark) => (mark === 'em' ? joinedAccent : mark)) } : span;
  });
  return { ...block, children };
}

const inlineMarks: PortableTextComponents['marks'] = {
  ...marks,
  [joinedAccent]: ({ children }) => <em data-joined="">{children}</em>,
};

/** One block's words without a `<p>`, for a heading or a `<small>`. */
export function InlineRichText({ block }: { readonly block: Block }) {
  return <PortableText value={markJoinedAccents(block)} components={{ marks: inlineMarks, block: { normal: Plain } }} />;
}
