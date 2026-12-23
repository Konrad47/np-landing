// Turns HTML into comparable text: one string per visible line of text.
//
// - Block elements start a new line. So do two inline elements that stand next to each other with
//   nothing but white space between them (rows of links), because JSX drops that white space.
// - Ordinary white space is collapsed as in a browser; non-breaking spaces stay.
// - `<wbr>` and comments leave no trace. Pictures, scripts and elements with `hidden` are left out.

const blockTags = new Set(
  ('address article aside blockquote body br button dd details div dl dt fieldset figcaption figure footer form ' +
    'h1 h2 h3 h4 header hr html label legend li main nav ol option p picture section select small summary table td tr ul')
    .split(' '),
);
const voidTags = new Set('br col hr img input link meta source wbr'.split(' '));
const silentTags = new Set('head noscript script style svg template textarea title'.split(' '));

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };

function decode(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
    if (/^#x/i.test(name)) return String.fromCodePoint(parseInt(name.slice(2), 16));
    if (name.startsWith('#')) return String.fromCodePoint(parseInt(name.slice(1), 10));
    const character = entities[name];
    if (character === undefined) throw new Error(`Unknown entity ${whole}`);
    return character;
  });
}

export function textOf(html: string): string[] {
  const lines: string[] = [];
  let line = '';
  let afterInlineEnd = false;
  let silentDepth = 0;
  const endLine = () => {
    const text = decode(line.replace(/[ \t\r\n\f]+/g, ' ').replace(/^ | $/g, ''));
    if (text) lines.push(text);
    line = '';
  };

  const tokens = html.matchAll(/<!--[\s\S]*?-->|<!doctype[^>]*>|<(\/?)([a-z][a-z0-9-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>|[^<]+|</gi);
  for (const token of tokens) {
    const tag = token[2]?.toLowerCase();
    if (tag === undefined) {
      if (token[0].startsWith('<!') || silentDepth > 0) continue;
      line += token[0];
      if (token[0].trim()) afterInlineEnd = false;
      continue;
    }
    const closing = token[1] === '/';
    const attributes = token[3] ?? '';
    const empty = voidTags.has(tag) || attributes.endsWith('/');

    if (silentDepth > 0) {
      if (!empty) silentDepth += closing ? -1 : 1;
      continue;
    }
    if (tag === 'wbr') continue;
    const hidden = /\shidden(?=[\s=/]|$)/i.test(attributes.replace(/"[^"]*"|'[^']*'/g, '""'));
    if (!closing && !empty && (silentTags.has(tag) || hidden)) {
      silentDepth = 1;
      if (blockTags.has(tag)) endLine();
      continue;
    }
    if (blockTags.has(tag)) {
      endLine();
      afterInlineEnd = false;
    } else if (closing) {
      afterInlineEnd = true;
    } else if (afterInlineEnd && !empty) {
      endLine();
      afterInlineEnd = false;
    }
  }
  endLine();
  return lines;
}

/** Applies entries of "changes" in new-texts.json to old lines. Each old text must occur in exactly one line; a line left empty is dropped. */
export function applyChanges(lines: string[], changes: { old: string; new: string }[]): string[] {
  const changed = changes.reduce((current, change) => {
    const hits = current.filter((text) => text.includes(change.old)).length;
    if (hits !== 1) throw new Error(`"${change.old}" is in ${hits} lines instead of one.`);
    return current.map((text) => text.replace(change.old, () => change.new));
  }, lines);
  return changed.filter((text) => text !== '');
}
