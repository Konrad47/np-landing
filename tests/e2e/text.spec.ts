import { expect, test } from '@playwright/test';
import newTexts from '../fixtures/new-texts.json' with { type: 'json' };
import oldTexts from '../fixtures/old-texts.json' with { type: 'json' };
import { applyChanges, textOf } from '../unit/text-of';

const { W1, W2, W3, W4, W5, W6, W7, W8, W9 } = newTexts.changes;
const home = oldTexts.home;
const patient = oldTexts.patient;
const scales = ['asrs', 'aq', 'phq-9', 'mdq', 'itq', 'oci', 'bsl-23', 'lsas', 'dudit', 'pgsi'] as const;

// The text of the delivered HTML, as a reader without scripts would see it.
test('each page shows the old text, apart from the sentences of "Wording"', async ({ request }) => {
  const lines = async (path: string) => textOf(await (await request.get(path)).text());

  const expectedHome = [
    ...home.skip,
    ...home.header,
    ...home.hero,
    ...home.poznajmy,
    ...home['o-mnie'],
    ...home.wsparcie,
    ...home.adhd,
    ...home.opinie,
    ...applyChanges(home.faq, [W1]),
    ...applyChanges(home.terminy, [W2, W3, W4, W5, W6]),
    ...applyChanges(home.kontakt, [W7]),
    ...newTexts.card,
    ...home.footer,
  ];
  expect(await lines('/')).toEqual(expectedHome);

  const expectedPatient = [
    ...patient.header,
    ...patient.title,
    ...patient.testy,
    ...scales.flatMap((id) => patient[id]),
    ...patient.end,
    ...patient.footer,
  ];
  expect(await lines('/dla-pacjenta')).toEqual(applyChanges(expectedPatient, [W8, W9]));
  expect(await lines('/prywatnosc')).toEqual(newTexts.privacyWithoutForm);

  const missing = await request.get('/nie-ma-takiej-strony');
  const html = await missing.text();
  expect(textOf(/<main[\s>][\s\S]*<\/main>/.exec(html)?.[0] ?? '')).toEqual(newTexts.notFound);
  expect(html).toContain(`<title>${newTexts.notFoundTitle}</title>`);
  // The short header and the footer are there as well.
  expect(html).toMatch(/<header[\s>]/);
  expect(html).toMatch(/<footer[\s>]/);

  // Nothing of the old booking or form wording is left.
  const all = (await Promise.all(['/', '/dla-pacjenta', '/prywatnosc'].map(lines))).flat().join('\n');
  for (const gone of ['wybierz godzinę', 'formularz kontaktowy', 'Zapisy online'])
    expect(all).not.toContain(gone);
});
