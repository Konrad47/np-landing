import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InlineRichText, RichText, fillText, fillTokens, type TokenValues } from '@/components/rich-text';
import generated from '@/content/content.generated.json';
import type { Block, LinkDef, Span } from '@/content/shared';

const values: TokenValues = {
  'od roku': '2022',
  'długość sesji': '50\u00a0minut',
  adres: 'ul. Przykładowa 1, Lublin',
  'gabinet 1 przy': 'ul. Przykładowej 1',
  'gabinet 2 nazwa': 'Poradnia',
  'gabinet 2 przy': 'ul. Innej 2',
  'e-mail': 'kontakt@example.com',
};

const span = (text: string, ...marks: string[]): Span => ({ _type: 'span', text, marks });
const block = (children: Span[], markDefs: LinkDef[] = [], style: Block['style'] = 'normal'): Block => ({ _type: 'block', style, children, markDefs });
const link = (_key: string, href: string): LinkDef => ({ _type: 'link', _key, href });
const render = (blocks: Block[]) => renderToStaticMarkup(<RichText blocks={blocks} />);

describe('rich text', () => {
  it('fills tokens and keeps the marks around them', () => {
    const blocks = [block([span('Sesja trwa '), span('{długość sesji}', 'strong'), span('. Od {od roku} roku.')])];
    expect(render(fillTokens(blocks, values))).toBe('<p>Sesja trwa <strong>50\u00a0minut</strong>. Od 2022 roku.</p>');
    expect(fillText('od {od roku} r., {adres}', values)).toBe('od 2022 r., ul. Przykładowa 1, Lublin');
  });

  it('turns {e-mail} into a mailto: link inside the surrounding marks', () => {
    const blocks = [block([span('Napisz na {e-mail}.', 'strong')])];
    expect(render(fillTokens(blocks, values))).toBe('<p><strong>Napisz na <a href="mailto:kontakt@example.com">kontakt@example.com</a>.</strong></p>');
  });

  it('renders a heading with <em> and no <p>', () => {
    const html = renderToStaticMarkup(
      <h2>
        <InlineRichText block={block([span('Diagnoza ADHD '), span('u dorosłych', 'em')])} />
      </h2>,
    );
    expect(html).toBe('<h2>Diagnoza ADHD <em>u dorosłych</em></h2>');
  });

  it('puts each block’s class on its <p> and renders h2', () => {
    const blocks = [block([span('Tytuł')], [], 'h2'), block([span('Jeden')]), block([span('Dwa')])];
    const html = renderToStaticMarkup(<RichText blocks={blocks} className="text" classNames={[undefined, 'lead']} />);
    expect(html).toBe('<h2>Tytuł</h2><p class="lead">Jeden</p><p class="text">Dwa</p>');
  });

  it('adds rel="noreferrer" to https: links only', () => {
    const hrefs = ['https://example.com/', '#terminy', 'mailto:a@example.com', 'tel:+48000000000', '/dla-pacjenta'];
    const blocks = [block(hrefs.map((_, i) => span(`${i}`, `k${i}`)), hrefs.map((href, i) => link(`k${i}`, href)))];
    expect(render(blocks)).toBe(
      '<p><a href="https://example.com/" rel="noreferrer">0</a><a href="#terminy">1</a><a href="mailto:a@example.com">2</a>' +
        '<a href="tel:+48000000000">3</a><a href="/dla-pacjenta">4</a></p>',
    );
  });

  it('keeps non-breaking spaces and typographic quotes as characters', () => {
    const text = 'Psychoterapia i\u00a0wsparcie „po przy” – tak';
    expect(render([block([span(text)])])).toBe(`<p>${text}</p>`);
  });
});

describe('accents in a heading', () => {
  const inline = (children: Span[]) => renderToStaticMarkup(<InlineRichText block={block(children)} />);

  it('marks an accent that starts or ends inside a word, so phones keep it in the word', () => {
    expect(inline([span('Arty'), span('kuły', 'em')])).toBe('Arty<em data-joined="">kuły</em>');
    expect(inline([span('pacjent', 'em'), span('ka')])).toBe('<em data-joined="">pacjent</em>ka');
  });

  it('leaves an accent that is a word or words of its own as it is', () => {
    expect(inline([span('Dla '), span('pacjenta', 'em')])).toBe('Dla <em>pacjenta</em>');
    expect(inline([span('Nie ma '), span('takiej strony', 'em'), span('.')])).toBe('Nie ma <em>takiej strony</em>.');
  });
});

describe('rich text lists', () => {
  it('renders bullet items as <ul> and numbered ones as <ol>', () => {
    const item = (text: string, listItem: 'bullet' | 'number'): Block => ({ ...block([span(text)]), listItem, level: 1 });
    const html = render([item('a', 'bullet'), item('b', 'bullet'), block([span('między')]), item('1', 'number')]);
    expect(html).toBe('<ul><li>a</li><li>b</li></ul><p>między</p><ol><li>1</li></ol>');
  });
});

describe('links to hidden parts in the loaded content', () => {
  afterEach(() => {
    vi.doUnmock('@/content/content.generated.json');
    vi.resetModules();
  });

  type Generated = typeof generated;

  /** The content as the site loads it, from a copy of the build's file changed by `edit`. */
  async function load(edit: (data: Generated) => void) {
    const data = structuredClone(generated);
    edit(data);
    vi.resetModules();
    vi.doMock('@/content/content.generated.json', () => ({ default: data }));
    return { ...(await import('@/content/content')), ...(await import('@/content/support')) };
  }

  const hide = (part: object) => Object.assign(part, { wlaczony: false });
  const wordsOf = (html: string) => html.replace(/<[^>]*>/g, '');

  it('shows the FAQ link to hidden Terminy as plain text with the same words, and keeps #kontakt', async () => {
    const shown = render((await load(() => {})).pytaniaFaq.pytania[0]!.odpowiedz);
    const hidden = render((await load((data) => hide(data.terminy))).pytaniaFaq.pytania[0]!.odpowiedz);

    expect(shown).toContain('href="#terminy"');
    expect(hidden).not.toContain('href="#terminy"');
    expect(hidden).toContain('href="#kontakt"');
    expect(wordsOf(hidden)).toBe(wordsOf(shown));
  });

  it('removes a link to a hidden page from an article body, and keeps /prywatnosc', async () => {
    const { articles } = await load((data) => {
      hide(data.dlaPacjenta);
      data.articles[0]!.tresc.push(block([span('Ankiety', 'a'), span(' i '), span('prywatność', 'b')], [link('a', '/dla-pacjenta'), link('b', '/prywatnosc')]) as never);
    });
    const html = articles.map((article) => render(article.tresc)).join('');

    expect(html).not.toContain('href="/dla-pacjenta"');
    expect(html).toContain('<p>Ankiety i <a href="/prywatnosc">prywatność</a></p>');
  });

  it('shows a Jak pomagam area without its link when the link leads to a hidden part', async () => {
    const linksOf = async (edit: (data: Generated) => void) => (await load(edit)).supportAreas.flatMap(({ link }) => (link ? [link.href] : []));

    expect(await linksOf(() => {})).toEqual(['#adhd']);
    expect(await linksOf((data) => hide(data.diagnozaAdhd))).toEqual([]);
  });
});
