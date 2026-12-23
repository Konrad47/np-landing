import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import NotFound from '@/app/not-found';
import PatientPage from '@/app/dla-pacjenta/page';
import { scales } from '@/content/scales';
import { pdfHref, scoringCardsHref } from '@/content/shared';
import newTexts from '../fixtures/new-texts.json';
import oldTexts from '../fixtures/old-texts.json';
import { applyChanges, textOf } from './text-of';

const patient = oldTexts.patient;

describe('patient page and 404 page', () => {
  it('shows the old text of the patient page, apart from W8 and W9', () => {
    const old = [
      ...patient.header,
      ...patient.title,
      ...patient.testy,
      ...scales.flatMap((scale) => patient[scale.id as keyof typeof patient]),
      ...patient.end,
      ...patient.footer,
    ];

    expect(textOf(renderToStaticMarkup(<PatientPage />))).toEqual(applyChanges(old, [newTexts.changes.W8, newTexts.changes.W9]));
  });

  it('shows the text of the 404 page from the spec, with its two links', () => {
    const html = renderToStaticMarkup(<NotFound />);
    const main = /<main[\s>][\s\S]*<\/main>/.exec(html)?.[0] ?? '';

    expect(textOf(main)).toEqual(newTexts.notFound);
    expect(main).toContain('<a class="button ');
    expect(main).toMatch(/href="\/">Strona główna<\/a>/);
    expect(main).toMatch(/href="\/#kontakt">Kontakt<\/a>/);
  });

  it('holds ten cards under their old ids and 11 downloads at their old addresses', () => {
    const html = renderToStaticMarkup(<PatientPage />);
    const ids = [...html.matchAll(/<article[^>]*? id="([^"]+)"/g)].map((match) => match[1]);
    const downloads = [...html.matchAll(/<a[^>]*? download=""[^>]*? href="([^"]+)"|<a[^>]*? href="([^"]+)"[^>]*? download=""/g)].map(
      (match) => match[1] ?? match[2],
    );

    expect(ids).toEqual(['asrs', 'aq', 'phq-9', 'mdq', 'itq', 'oci', 'bsl-23', 'lsas', 'dudit', 'pgsi']);
    expect(downloads).toEqual([
      scoringCardsHref,
      ...scales.flatMap((scale) => [...scale.links.map(() => undefined), pdfHref(scale)]).filter((href) => href !== undefined),
    ]);
    expect(downloads).toHaveLength(11);
    for (const href of downloads) expect(existsSync(join(process.cwd(), 'public', href ?? '')), href).toBe(true);
    // Every card is there, whole, and none is hidden in the delivered HTML.
    expect(html.match(/<article[^>]*? data-reveal(?:="[^"]*")?[ >]/g)).toHaveLength(10);
    expect(html).not.toMatch(/<article[^>]*? hidden=""/);
  });
});
