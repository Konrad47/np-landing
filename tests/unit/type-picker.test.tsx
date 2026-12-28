import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { ConsultationType } from '@/booking/consultation-types';
import { TypePicker } from '@/booking/type-picker';

const types: ConsultationType[] = [
  { slug: 'diagnoza', title: 'Sesja Diagnostyczna', minutes: 50, description: 'Wywiad <b>DIVA-5</b>.', price: 15000, currency: 'pln' },
  { slug: 'rozmowa', title: 'Rozmowa wstępna', minutes: 20, description: '', price: 0, currency: 'pln' },
];

function render(chosen?: string, shown = types) {
  return renderToStaticMarkup(<TypePicker user="test-gabinet" types={shown} chosen={chosen} />);
}

/** The opening tags of the links, in order. */
const links = (html: string) => html.match(/<a [^>]*>/g) ?? [];

describe('TypePicker', () => {
  it('labels a group holding one link per type, in the given order, with title, length and price', () => {
    const html = render();
    const id = /<span id="([^"]+)"[^>]*>Rodzaj konsultacji<\/span>/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html).toMatch(new RegExp(`<div(?=[^>]* role="group")(?=[^>]* aria-labelledby="${id}")[^>]*>`));
    expect(links(html).map((tag) => /href="([^"]*)"/.exec(tag)?.[1])).toEqual([
      'https://cal.com/test-gabinet/diagnoza',
      'https://cal.com/test-gabinet/rozmowa',
    ]);
    expect(html).toContain('<strong>Sesja Diagnostyczna</strong><span>50 min · 150\u00a0zł</span></a>');
    expect(html).toContain('<strong>Rozmowa wstępna</strong><span>20 min · bezpłatnie</span></a>');
  });

  it('marks the chosen link alone and shows its description as text', () => {
    const html = render('diagnoza');
    const [first, second] = links(html);
    expect(first).toContain('aria-current="true"');
    expect(second).not.toContain('aria-current');
    expect(html).toMatch(/<p[^>]*>Wywiad &lt;b&gt;DIVA-5&lt;\/b&gt;\.<\/p>/);
  });

  it('shows no mark and no description without a choice, and no paragraph for an empty description', () => {
    const none = render();
    expect(none).not.toContain('aria-current');
    expect(none).not.toContain('<p');
    expect(none).not.toContain('DIVA-5');
    expect(render('rozmowa')).not.toContain('<p');
  });

  it('renders one link for one type', () => {
    expect(links(render(undefined, types.slice(0, 1)))).toHaveLength(1);
  });
});
