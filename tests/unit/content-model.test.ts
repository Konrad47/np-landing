import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  collections,
  collectionTypes,
  documents,
  documentTypes,
  emailPattern,
  findDuplicateIds,
  isBlankBlocks,
  isBlankText,
  isReservedId,
  parseBookingLink,
  topics,
  webhookTypes,
  contentTypes,
  type Block,
  type Field,
} from '@/content/model';
import { contentSchema, parseContent } from '@/content/schema';
import { packageNoun, scoringCardsHref } from '@/content/shared';

// A valid value for every field of the model, so each test changes one thing and sees it refused.

function block(text: string, marks: string[] = []): Block {
  return { _type: 'block', style: 'normal', markDefs: [], children: [{ _type: 'span', text, marks }] };
}

function sample(field: Field, index = 0): unknown {
  switch (field.kind) {
    case 'obiekt':
      return Object.fromEntries(field.fields.map((f) => [f.name, sample(f, index)]));
    case 'lista':
      return [0, 1].map((i) => (typeof field.item === 'string' ? sample({ name: 'x', title: 'x', kind: field.item }, i) : sampleObject(field.item.fields, i)));
    case 'tekst':
      // A field marked as an e-mail address must hold one.
      return 'email' in field && field.email ? 'gabinet@example.pl' : 'Tekst';
    case 'akapit':
      return 'Tekst';
    case 'akcent':
    case 'wiersz':
      return [block('Tekst')];
    case 'opis':
    case 'dokument':
    case 'tresc':
      return [block('Akapit')];
    case 'liczba':
      return field.min ?? 1;
    case 'adres':
      return 'https://example.pl/';
    case 'pdf':
      return { url: 'file:///materialy/plik.pdf' };
    case 'id':
      return `id-${index}`;
    case 'data':
      return '2025-12-03';
    case 'temat':
      return topics[0];
    case 'obraz':
      return { url: 'file:///okladki/okladka.png', mimeType: 'image/png' };
    case 'tematy':
      return ['Lęk i stres', 'Sen'];
    case 'przelacznik':
      return false;
  }
}

function sampleObject(fields: readonly Field[], index = 0): Record<string, unknown> {
  return Object.fromEntries(fields.map((f) => [f.name, sample(f, index)]));
}

/** Content made from the model, as plain data the tests may change. */
function content(): Record<string, Record<string, unknown>> {
  const data = Object.fromEntries(documents.map((d) => [d.type, sampleObject(d.fields)]));
  // The booking link must be a Cal.com consultation, even while the calendar is off.
  data.kalendarzRezerwacji!.linkDoRezerwacji = 'https://cal.com/natalia/konsultacja';
  return data;
}

const collection = (type: string): { type: string; title: string; fields: readonly Field[] } => collections.find((c) => c.type === type)!;

/** Content with two articles and two topics, made from the collections. */
function withArticles(): Record<string, unknown> & { articles: Record<string, unknown>[]; articleTopics: Record<string, unknown>[] } {
  return {
    ...content(),
    articles: [0, 1].map((i) => sampleObject(collection('artykul').fields, i)),
    articleTopics: ['Lęk i stres', 'Sen'].map((nazwa) => ({ nazwa })),
  };
}

function problem(data: unknown): string {
  try {
    parseContent(data);
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error('the content was accepted');
}

describe('the booking link', () => {
  it('accepts a Cal.com profile or one consultation, with or without a trailing slash, and nothing else', () => {
    const accepted: [string, { user: string; event?: string }][] = [
      ['https://cal.com/natalia-pisarek-ilocws', { user: 'natalia-pisarek-ilocws' }],
      ['https://cal.com/n.pisarek_2/', { user: 'n.pisarek_2' }],
      ['https://cal.com/natalia-pisarek/konsultacja-online', { user: 'natalia-pisarek', event: 'konsultacja-online' }],
      ['https://cal.com/n.pisarek_2/sesja-50/', { user: 'n.pisarek_2', event: 'sesja-50' }],
    ];
    for (const [link, parsed] of accepted) expect(parseBookingLink(link), link).toStrictEqual(parsed);
    for (const refused of [
      'http://cal.com/natalia',
      'http://cal.com/natalia/konsultacja',
      'https://app.cal.com/natalia/konsultacja',
      'https://example.com/natalia',
      'https://cal.com/natalia?month=2027-01',
      'https://cal.com/natalia/konsultacja?month=2027-01',
      'https://cal.com/natalia#termin',
      'https://cal.com/natalia/konsultacja#termin',
      'https://cal.com/natalia/konsultacja/50',
      'https://cal.com/',
      'https://cal.com//konsultacja',
      'https://cal.com/natalia//',
      'https://cal.com/-natalia',
      'https://cal.com/natalia/-konsultacja',
      ' https://cal.com/natalia/konsultacja',
      '',
    ]) {
      expect(parseBookingLink(refused), refused).toBeNull();
    }
  });

  it('refuses a bad link with a message naming both forms, and the field hint names the profile first', () => {
    const data = content();
    data.kalendarzRezerwacji!.linkDoRezerwacji = 'https://cal.com/natalia/konsultacja/50';
    expect(problem(data)).toContain('Link do rezerwacji musi mieć postać https://cal.com/nazwa-uzytkownika (profil) albo https://cal.com/nazwa-uzytkownika/nazwa-konsultacji, bez niczego po nazwie.');
    const field = documents.find((d) => d.type === 'kalendarzRezerwacji')!.fields.find((f) => f.name === 'linkDoRezerwacji')!;
    expect('hint' in field ? field.hint : undefined).toMatch(/profilu.*https:\/\/cal\.com\/nazwa\b(?!\/).*konsultacji.*https:\/\/cal\.com\/nazwa\/konsultacja-online/);
  });
});

describe('content schema', () => {
  it('accepts content built from the model', () => {
    expect(contentSchema.safeParse(content()).success).toBe(true);
  });

  it('names the document, the field and the rule of a missing required text', () => {
    const data = content();
    delete data.diagnozaAdhd!.nadtytul;
    expect(problem(data)).toMatch(/"diagnozaAdhd".*"nadtytul".*Nadtytuł.*missing/);

    data.diagnozaAdhd!.nadtytul = '   ';
    expect(problem(data)).toMatch(/"nadtytul".*empty/);
  });

  it('refuses a price that is not a whole number or out of range', () => {
    const data = content();
    data.diagnozaAdhd!.cena = 1000.5;
    expect(problem(data)).toMatch(/"cena".*whole number/);
    data.diagnozaAdhd!.cena = '1000';
    expect(problem(data)).toMatch(/"cena".*number/);
    data.diagnozaAdhd!.cena = 0;
    expect(problem(data)).toMatch(/"cena".*at least 1/);
  });

  it('refuses a mark, a style or a second block the field does not allow', () => {
    const data = content();
    data.diagnozaAdhd!.naglowek = [block('Diagnoza ', ['strong'])];
    expect(problem(data)).toMatch(/"naglowek.*mark "strong"/);

    data.diagnozaAdhd!.naglowek = [{ ...block('Diagnoza'), style: 'h2' }];
    expect(problem(data)).toMatch(/"naglowek/);

    data.diagnozaAdhd!.naglowek = [block('Jeden'), block('Dwa')];
    expect(problem(data)).toMatch(/"naglowek/);

    data.diagnozaAdhd!.naglowek = [{ ...block('Diagnoza ADHD '), children: [{ _type: 'span', text: 'Diagnoza ADHD ', marks: [] }, { _type: 'span', text: 'u dorosłych', marks: ['em'] }] }];
    data.diagnozaAdhd!.opis = [{ ...block('Punkt'), listItem: 'bullet' }];
    expect(problem(data)).toMatch(/"opis.*list/);

    // A link mark must point at a link of its own block.
    data.diagnozaAdhd!.opis = [block('Bez linku', ['k1'])];
    expect(problem(data)).toMatch(/"opis.*mark "k1"/);
    data.diagnozaAdhd!.opis = [{ ...block('Link', ['k1']), markDefs: [{ _type: 'link', _key: 'k1', href: '#kontakt' }] }];
    expect(contentSchema.safeParse(data).success).toBe(true);
  });

  it('refuses unknown tokens, {usługa e-mail} outside "Z formularzem" and {e-mail} in a link', () => {
    const data = content();
    data.terminy!.opis = [block('Sesja trwa {czas}.')];
    expect(problem(data)).toMatch(/"terminy".*"opis.*\{czas\}/);

    data.terminy!.opis = [block('Sesja trwa {długość sesji}. Od {od roku} roku.')];
    expect(contentSchema.safeParse(data).success).toBe(true);

    data.prywatnosc!.bezFormularza = [block('Wysyła usługa {usługa e-mail}.')];
    expect(problem(data)).toMatch(/"bezFormularza.*\{usługa e-mail\}/);
    data.prywatnosc!.bezFormularza = [block('Napisz na {e-mail}.')];
    data.prywatnosc!.zFormularzem = [block('Wysyła usługa {usługa e-mail}.')];
    expect(contentSchema.safeParse(data).success).toBe(true);

    data.prywatnosc!.bezFormularza = [{ ...block('{e-mail}', ['k1']), markDefs: [{ _type: 'link', _key: 'k1', href: '#kontakt' }] }];
    expect(problem(data)).toMatch(/"bezFormularza.*\{e-mail\}/);

    // A token split by formatting would show as plain text.
    data.prywatnosc!.bezFormularza = [{ ...block('{e-'), children: [{ _type: 'span', text: '{e-', marks: [] }, { _type: 'span', text: 'mail}', marks: ['strong'] }] }];
    expect(problem(data)).toMatch(/"bezFormularza/);
  });

  it('refuses duplicate questionnaire ids', () => {
    expect(findDuplicateIds(['asrs', 'aq', 'asrs', undefined, 'aq'])).toEqual(['asrs', 'aq']);
    expect(findDuplicateIds(['asrs', 'aq'])).toEqual([]);

    const data = content();
    const list = data.kwestionariusze!.kwestionariusze as Record<string, unknown>[];
    list[1]!.identyfikator = list[0]!.identyfikator;
    expect(problem(data)).toMatch(/"kwestionariusze".*id-0/);
  });

  it('refuses a questionnaire id that would take the scoring cards’ file name', () => {
    expect(isReservedId('punktacja')).toBe(true);
    expect(isReservedId('punktacja-2')).toBe(false);
    expect(scoringCardsHref).toBe('/materialy/punktacja.pdf');

    const data = content();
    (data.kwestionariusze!.kwestionariusze as Record<string, unknown>[])[0]!.identyfikator = 'punktacja';
    expect(problem(data)).toMatch(/"kwestionariusze\[0\]\.identyfikator".*"punktacja".*scoring cards/);
  });

  it('refuses formatted text whose blocks hold only spaces', () => {
    expect(isBlankText('  \n ')).toBe(true);
    expect(isBlankText(' a ')).toBe(false);
    expect(isBlankBlocks([])).toBe(true);
    expect(isBlankBlocks([block(' '), block('')])).toBe(true);
    expect(isBlankBlocks([block(' '), block('Tekst')])).toBe(false);
    // The Studio passes its own loose values.
    expect(isBlankBlocks([{ children: [{ text: undefined }] }, {}])).toBe(true);

    const data = content();
    data.terminy!.opis = [block('   '), block('')];
    expect(problem(data)).toMatch(/"terminy".*"opis".*empty/);
    data.terminy!.opis = [block(' '), block('Akapit')];
    expect(contentSchema.safeParse(data).success).toBe(true);
    // An optional text too may not be only spaces.
    (data.daneKontaktowe!.gabinet1 as Record<string, unknown>).nazwa = '  ';
    expect(problem(data)).toMatch(/"gabinet1\.nazwa".*empty/);
  });

  it('reads an on/off switch as true or false, and refuses a missing value or a text', () => {
    const data = content();
    data.regulamin!.wlaczony = true;
    data.kalendarzRezerwacji!.wlaczony = true;
    expect(parseContent(data).regulamin.wlaczony).toBe(true);
    data.regulamin!.wlaczony = false;
    data.kalendarzRezerwacji!.wlaczony = false;
    expect(parseContent(data).kalendarzRezerwacji.wlaczony).toBe(false);

    delete data.regulamin!.wlaczony;
    expect(problem(data)).toMatch(/document "regulamin", field "wlaczony" \(Regulamin na stronie\): is required but missing/);
    data.regulamin!.wlaczony = 'true';
    expect(problem(data)).toMatch(/"wlaczony".*must be on or off \(true or false\)/);
  });
});

describe('the show/hide switches', () => {
  const linksSentence = 'Linki do ukrytej części w tekstach stają się zwykłym tekstem.';
  const publishSentence = 'Zmiana działa po „Opublikuj zmiany na stronie”.';
  const fieldsOf = (type: string): readonly Field[] => documents.find((d) => d.type === type)!.fields;
  const switchOf = (type: string, name: string) => fieldsOf(type).find((f) => f.name === name)!;

  it('gives eight sections and two pages an optional "… na stronie" switch that counts as shown while missing', () => {
    const shown = documents.flatMap((d) =>
      d.fields.flatMap((f) => (f.kind === 'przelacznik' && 'whenMissing' in f && f.whenMissing === true ? [[d.type, f.name, f.title, f.optional]] : [])),
    );
    expect(shown).toEqual([
      ['cytat', 'wlaczony', 'Cytat na stronie', true],
      ['oMnie', 'wlaczony', 'O mnie na stronie', true],
      ['jakPomagam', 'wlaczony', 'Jak pomagam na stronie', true],
      ['diagnozaAdhd', 'wlaczony', 'Diagnoza ADHD na stronie', true],
      ['opinieNaglowek', 'wlaczony', 'Opinie na stronie', true],
      ['faqNaglowek', 'wlaczony', 'FAQ na stronie', true],
      ['terminy', 'wlaczony', 'Terminy na stronie', true],
      ['dlaPacjenta', 'wlaczony', 'Dla pacjenta na stronie', true],
      ['artykulyStrona', 'wlaczony', 'Artykuły na stronie', true],
      ['artykulyStrona', 'zajawkaWlaczona', 'Najnowsze artykuły na stronie głównej', true],
    ]);
    for (const [type, name] of shown as [string, string][]) {
      const hint = (switchOf(type, name) as { hint?: string }).hint ?? '';
      expect(hint.endsWith(`${linksSentence} ${publishSentence}`), `${type}.${name}`).toBe(true);
    }
    expect((switchOf('oMnie', 'wlaczony') as { hint?: string }).hint).toMatch(/Liczby/);
    expect((switchOf('terminy', 'wlaczony') as { hint?: string }).hint).toMatch(/kalendarz[\s\S]*„Umów wizytę”[\s\S]*Kontakt/);
    expect((switchOf('artykulyStrona', 'wlaczony') as { hint?: string }).hint).toMatch(/wszystkie artykuły[\s\S]*najnowsze artykuły na stronie głównej/i);
  });

  it('puts each switch first in its document, the teaser’s directly before its heading', () => {
    for (const type of ['cytat', 'oMnie', 'jakPomagam', 'diagnozaAdhd', 'opinieNaglowek', 'faqNaglowek', 'terminy', 'dlaPacjenta', 'artykulyStrona']) {
      expect(fieldsOf(type)[0]?.name, type).toBe('wlaczony');
    }
    const page = fieldsOf('artykulyStrona').map((f) => f.name);
    expect(page.indexOf('zajawkaWlaczona') + 1).toBe(page.indexOf('naglowekZajawki'));
    expect(fieldsOf('kontakt')[0]).toEqual({
      name: 'formularzWlaczony',
      title: 'Formularz kontaktowy na stronie',
      kind: 'przelacznik',
      optional: true,
      whenMissing: false,
      hint: 'Formularz działa dopiero po podłączeniu domeny i kluczy (docs/hand-over.md § 6). Do tego czasu strona pokazuje kartę „Zadzwoń lub napisz”. Zmiana działa po „Opublikuj zmiany na stronie”.',
    });
    // The booking chain's switches stay required, and the pages without a switch get none.
    for (const type of ['kalendarzRezerwacji', 'regulamin']) expect(switchOf(type, 'wlaczony'), type).not.toHaveProperty('optional');
    for (const type of ['powitanie', 'prywatnosc', 'strona404', 'liczby']) {
      expect(fieldsOf(type).some((f) => f.kind === 'przelacznik'), type).toBe(false);
    }
  });

  it('accepts content with every optional switch missing, and still refuses a switch stored as text', () => {
    const data = content();
    delete data.cytat!.wlaczony;
    delete data.kontakt!.formularzWlaczony;
    delete data.artykulyStrona!.zajawkaWlaczona;
    const parsed = parseContent(data);
    expect([parsed.cytat.wlaczony, parsed.kontakt.formularzWlaczony, parsed.artykulyStrona.zajawkaWlaczona]).toEqual([undefined, undefined, undefined]);
    data.terminy!.wlaczony = 'false';
    expect(problem(data)).toMatch(/document "terminy", field "wlaczony" \(Terminy na stronie\): must be on or off/);
  });
});

describe('the practice e-mail', () => {
  const message = 'Wpisz adres e-mail, na przykład gabinet@example.pl.';
  const seed = readFileSync(new URL('../../assets/content/seed.ndjson', import.meta.url), 'utf8');
  const seedEmail = (JSON.parse(seed.split('\n').find((line) => line.includes('"_id":"daneKontaktowe"'))!) as { email: string }).email;

  it('refuses a value that is not an e-mail address with the fixed message, and accepts the seed’s address', () => {
    expect(emailPattern.source).toBe('^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$');
    for (const value of ['gabinet', 'a@b', 'a b@c.pl']) {
      const data = content();
      data.daneKontaktowe!.email = value;
      expect(problem(data), value).toBe(`Content check failed: document "daneKontaktowe", field "email" (E-mail): ${message}`);
    }
    const data = content();
    data.daneKontaktowe!.email = seedEmail;
    expect(parseContent(data).daneKontaktowe.email).toBe(seedEmail);
  });

  it('marks only Dane kontaktowe › E-mail as an address, with the hint about confirming it in Cloudflare', () => {
    const emailFields = documents.flatMap((d) => d.fields.filter((f) => 'email' in f && f.email === true).map((f) => `${d.type}.${f.name}`));
    expect(emailFields).toEqual(['daneKontaktowe.email']);
    const field = documents.find((d) => d.type === 'daneKontaktowe')!.fields.find((f) => f.name === 'email')!;
    expect(field.hint).toBe(
      'Na ten adres przychodzą wiadomości z formularza. Nowy adres trzeba najpierw potwierdzić w Cloudflare (poproś o dodanie go i kliknij link z e-maila) – do tego czasu wysyłanie z formularza się nie uda.',
    );
  });
});

describe('articles in the content model', () => {
  it('samples the kinds obraz, tematy and tresc, and parses articles and topics beside the documents', () => {
    const parsed = parseContent(withArticles());
    expect(parsed.articles).toHaveLength(2);
    expect(parsed.articles[0]).toMatchObject({ adres: 'id-0', okladka: { url: 'file:///okladki/okladka.png', mimeType: 'image/png' }, tematy: ['Lęk i stres', 'Sen'] });
    expect(parsed.articleTopics.map(({ nazwa }) => nazwa)).toEqual(['Lęk i stres', 'Sen']);
    // Content without the collections still parses, with empty lists.
    const bare = parseContent(content());
    expect([bare.articles, bare.articleTopics]).toEqual([[], []]);
  });

  it('defines the collections artykul and tematArtykulu with the fields, kinds and hints Natalia sees', () => {
    expect(collections.map((c) => [c.type, c.title])).toEqual([
      ['artykul', 'Artykuły'],
      ['tematArtykulu', 'Tematy artykułów'],
    ]);
    expect(collection('tematArtykulu').fields.map((f) => [f.name, f.title, f.kind])).toEqual([['nazwa', 'Nazwa', 'tekst']]);
    expect(collection('artykul').fields.map((f) => [f.name, f.title, f.kind, f.hint])).toEqual([
      ['tytul', 'Tytuł', 'tekst', undefined],
      ['adres', 'Adres strony', 'id', 'Część adresu po /artykuly/. Po publikacji lepiej go nie zmieniać – stare linki przestaną działać.'],
      ['data', 'Data', 'data', 'Pokazuje się przy artykule i ustala kolejność na liście.'],
      ['tematy', 'Tematy', 'tematy', 'Wybierz z listy „Tematy artykułów”. Artykuł może mieć kilka tematów.'],
      ['okladka', 'Okładka', 'obraz', 'Zdjęcie JPG lub PNG, najlepiej poziome. Strona sama je przytnie i zmniejszy.'],
      ['opisOkladki', 'Opis okładki', 'tekst', 'Jedno zdanie o tym, co widać na zdjęciu – dla osób korzystających z czytników ekranu.'],
      ['wstep', 'Wstęp', 'akapit', '2–3 zdania. Pokazują się na liście artykułów i w wynikach wyszukiwania.'],
      ['tresc', 'Treść', 'tresc', undefined],
    ]);
    expect(collection('artykul').fields.find((f) => f.name === 'adres')).toMatchObject({ from: 'tytul' });
    expect(collection('artykul').fields.every((f) => !f.optional)).toBe(true);
  });

  it('lets an article body hold bullet and numbered lists of one level, while dokument still refuses lists', () => {
    const data = withArticles();
    data.articles[0]!.tresc = [
      { ...block('Śródtytuł'), style: 'h2' },
      { ...block('Punkt'), listItem: 'bullet', level: 1 },
      { ...block('Krok'), listItem: 'number', level: 1 },
      { ...block('Link', ['k1']), markDefs: [{ _type: 'link', _key: 'k1', href: '/dla-pacjenta' }] },
    ];
    expect(parseContent(data).articles[0]!.tresc.map((b) => b.listItem)).toEqual([undefined, 'bullet', 'number', undefined]);

    data.articles[0]!.tresc = [{ ...block('Głębiej'), listItem: 'bullet', level: 2 }];
    expect(problem(data)).toMatch(/article "id-0", field "tresc.*Treść.*level/);
    data.articles[0]!.tresc = [{ ...block('Kwadrat'), listItem: 'square', level: 1 }];
    expect(problem(data)).toMatch(/tresc.*list/);
    data.articles[0]!.tresc = [block('Pogrubienie', ['em'])];
    expect(problem(data)).toMatch(/tresc.*mark "em"/);

    const policy = content();
    policy.prywatnosc!.bezFormularza = [{ ...block('Punkt'), listItem: 'bullet', level: 1 }];
    expect(problem(policy)).toMatch(/"bezFormularza.*list/);
  });

  it('refuses an article without a cover, with a blank cover description, a cover that is no JPEG, PNG or WebP, or repeated or missing topics', () => {
    const refused = (change: (article: Record<string, unknown>) => void) => {
      const data = withArticles();
      change(data.articles[1]!);
      return problem(data);
    };
    expect(refused((a) => delete a.okladka)).toMatch(/okladka.*Okładka.*missing/);
    expect(refused((a) => (a.opisOkladki = '  '))).toMatch(/opisOkladki.*Opis okładki.*empty/);
    expect(refused((a) => (a.okladka = { url: 'https://cdn.sanity.io/x.gif', mimeType: 'image/gif' }))).toMatch(/okladka.*JPG, PNG lub WebP/);
    expect(refused((a) => (a.tematy = []))).toMatch(/tematy.*Tematy.*at least 1/);
    expect(refused((a) => (a.tematy = ['Sen', 'Sen']))).toMatch(/tematy.*repeated: Sen/);
    expect(refused((a) => (a.tresc = [block('Od {od roku} roku, {usługa e-mail}.')]))).toMatch(/tresc.*\{usługa e-mail\}/);
    expect(refused((a) => (a.data = '12 grudnia 2026'))).toMatch(/data.*date/);
    const topicless = withArticles();
    topicless.articleTopics[0]!.nazwa = ' ';
    // A topic with a blank name is named by its place in the list.
    expect(problem(topicless)).toMatch(/topic no\. 1, field "nazwa" \(Nazwa\).*empty/);
  });

  it('adds Artykuły – strona to the Strony group after Dla pacjenta, keeps collections out of documentTypes, lists both as edited types and gives the webhook the publish document alone', () => {
    const pages = documents.filter((d) => d.group === 'strony').map((d) => d.type);
    expect(pages).toEqual(['dlaPacjenta', 'artykulyStrona', 'prywatnosc', 'regulamin', 'strona404']);
    const page = documents.find((d) => d.type === 'artykulyStrona')!;
    expect(page.title).toBe('Artykuły – strona');
    expect(page.fields.map((f) => [f.name, f.kind])).toEqual([
      ['wlaczony', 'przelacznik'],
      ['naglowek', 'akcent'],
      ['wstep', 'akapit'],
      ['zajawkaWlaczona', 'przelacznik'],
      ['naglowekZajawki', 'akcent'],
      ['zakonczenie', 'akapit'],
      ['seoTytul', 'tekst'],
      ['seoOpis', 'akapit'],
    ]);
    expect(collectionTypes).toEqual(['artykul', 'tematArtykulu']);
    expect(documentTypes).toContain('artykulyStrona');
    expect(documentTypes.some((type) => (collectionTypes as readonly string[]).includes(type))).toBe(false);
    expect(contentTypes).toEqual([...documentTypes, ...collectionTypes]);
    expect(webhookTypes).toEqual(['publikacjaStrony']);
  });
});

describe('packageNoun', () => {
  it('picks the Polish plural form of "spotkanie"', () => {
    expect(packageNoun(1)).toBe('spotkanie');
    expect(packageNoun(3)).toBe('spotkania');
    expect(packageNoun(5)).toBe('spotkań');
    expect(packageNoun(12)).toBe('spotkań');
    expect(packageNoun(22)).toBe('spotkania');
  });
});

describe('module boundaries', () => {
  const source = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

  it('keeps model.ts and origin.ts free of imports, and next.config.ts off site.ts', () => {
    expect(source('src/content/model.ts')).not.toMatch(/^\s*import\b/m);
    expect(source('src/lib/origin.ts')).not.toMatch(/^\s*import\b/m);
    expect(source('next.config.ts')).not.toMatch(/lib\/site/);
    expect(source('next.config.ts')).toMatch(/from '\.\/src\/lib\/origin\.ts'/);
  });
});
