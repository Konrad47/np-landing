import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Faq } from '@/sections/faq';
import { Support } from '@/sections/support';
import newTexts from '../fixtures/new-texts.json';
import oldTexts from '../fixtures/old-texts.json';
import { applyChanges, textOf } from './text-of';

const { W1 } = newTexts.changes;

describe('support and FAQ', () => {
  it('shows the old text in the support section', () => {
    expect(textOf(renderToStaticMarkup(<Support />))).toEqual(oldTexts.home.wsparcie);
  });

  it('shows the old text in the FAQ, apart from W1', () => {
    expect(textOf(renderToStaticMarkup(<Faq />))).toEqual(applyChanges(oldTexts.home.faq, [W1]));
  });

  it('leads from the W1 link to the booking section', () => {
    expect(renderToStaticMarkup(<Faq />)).toContain(`<a href="#terminy">${W1.link}</a>`);
  });
});
