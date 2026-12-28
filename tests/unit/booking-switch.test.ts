import { describe, expect, it } from 'vitest';
import { readSeed, toContentInput } from '../../scripts/content.ts';
import { bookingConnectSources, bookingSwitch } from '@/booking/switch';
import { switchProblems } from '@/content/model';
import { parseContent } from '@/content/schema';

// The booking chain: Regulamin needs Dane firmy, Kalendarz needs Regulamin and a link, and a link
// must be a Cal.com consultation. The build and the Studio both read these problems from one function.

const termsWithoutFirm = 'Regulamin można włączyć dopiero po uzupełnieniu danych firmy (Dane kontaktowe › Dane firmy: nazwa, adres, NIP).';
const calendarWithoutTerms = 'Kalendarz można włączyć dopiero, gdy regulamin jest włączony (Regulamin › Regulamin na stronie).';
const calendarWithoutLink = 'Kalendarz można włączyć dopiero po wklejeniu linku do rezerwacji z Cal.com.';
const badLink = 'Link do rezerwacji musi mieć postać https://cal.com/nazwa-uzytkownika (profil) albo https://cal.com/nazwa-uzytkownika/nazwa-konsultacji, bez niczego po nazwie.';
const termsStillNeeded = 'Regulaminu nie można wyłączyć, dopóki kalendarz jest włączony. Najpierw wyłącz kalendarz.';
const firmStillNeeded = 'Danych firmy nie można usunąć, dopóki regulamin jest włączony.';

const link = 'https://cal.com/natalia-pisarek/konsultacja-online';
const allOn = { kalendarzOn: true, link, regulaminOn: true, firmDetails: true };
const allOff = { kalendarzOn: false, regulaminOn: false, firmDetails: false };

describe('switchProblems', () => {
  it('returns the forward problems of the chain, in order, each with its Polish message and field', () => {
    expect(switchProblems(allOn)).toEqual([]);
    expect(switchProblems(allOff)).toEqual([]);
    expect(switchProblems({ ...allOff, regulaminOn: true })).toEqual([{ document: 'regulamin', field: 'wlaczony', message: termsWithoutFirm }]);
    expect(switchProblems({ ...allOn, regulaminOn: false })).toEqual([{ document: 'kalendarzRezerwacji', field: 'wlaczony', message: calendarWithoutTerms }]);
    expect(switchProblems({ ...allOn, link: '  ' })).toEqual([{ document: 'kalendarzRezerwacji', field: 'wlaczony', message: calendarWithoutLink }]);
    // A bad link is refused even while the calendar is off.
    expect(switchProblems({ ...allOff, link: 'https://cal.com/natalia/a/b' })).toEqual([{ document: 'kalendarzRezerwacji', field: 'linkDoRezerwacji', message: badLink }]);
    // Everything broken at once: the four problems in the spec's order.
    expect(switchProblems({ kalendarzOn: true, link: '', regulaminOn: true, firmDetails: false }).map((p) => p.message)).toEqual([termsWithoutFirm, calendarWithoutLink]);
    expect(switchProblems({ kalendarzOn: true, link: 'http://cal.com/a/b', regulaminOn: false, firmDetails: false }).map((p) => p.message)).toEqual([calendarWithoutTerms, badLink]);
  });

  it('names the reverse move on the field the Studio is changing', () => {
    const termsOff = switchProblems({ ...allOn, regulaminOn: false }, { document: 'regulamin', field: 'wlaczony' });
    expect(termsOff.filter((p) => p.document === 'regulamin' && p.field === 'wlaczony')).toEqual([{ document: 'regulamin', field: 'wlaczony', message: termsStillNeeded }]);
    expect(switchProblems({ ...allOff, regulaminOn: false }, { document: 'regulamin', field: 'wlaczony' })).toEqual([]);

    const firmRemoved = switchProblems({ ...allOn, firmDetails: false }, { document: 'daneKontaktowe', field: 'daneFirmy' });
    expect(firmRemoved.filter((p) => p.document === 'daneKontaktowe' && p.field === 'daneFirmy')).toEqual([{ document: 'daneKontaktowe', field: 'daneFirmy', message: firmStillNeeded }]);
    expect(switchProblems({ ...allOff, firmDetails: false }, { document: 'daneKontaktowe', field: 'daneFirmy' })).toEqual([]);
    // The build passes no `changed`, so it never sees a reverse message.
    expect(switchProblems({ ...allOn, regulaminOn: false }).map((p) => p.message)).not.toContain(termsStillNeeded);
  });

  it('stops the content step on a broken chain, naming the document, the field and its title', () => {
    const documents = readSeed().map((d) => (d._id === 'kalendarzRezerwacji' ? { ...d, wlaczony: true } : d));
    expect(() => parseContent(toContentInput(documents))).toThrow(
      `Content check failed: document "kalendarzRezerwacji", field "wlaczony" (Kalendarz na stronie): ${calendarWithoutTerms} (and 1 more)`,
    );
    const linked = readSeed().map((d) => (d._id === 'kalendarzRezerwacji' ? { ...d, linkDoRezerwacji: 'https://cal.com/natalia?x=1' } : d));
    expect(() => parseContent(toContentInput(linked))).toThrow(`document "kalendarzRezerwacji", field "linkDoRezerwacji" (Link do rezerwacji): ${badLink}`);
  });
});

describe('bookingSwitch', () => {
  it('is off while the calendar is off, and on with the user, the event and the link while it is on', () => {
    expect(bookingSwitch({ wlaczony: false })).toEqual({ on: false });
    // A link alone does not switch the calendar on.
    expect(bookingSwitch({ wlaczony: false, linkDoRezerwacji: link })).toEqual({ on: false });
    expect(bookingSwitch({ wlaczony: true, linkDoRezerwacji: link })).toEqual({ on: true, user: 'natalia-pisarek', event: 'konsultacja-online', link });
  });

  it('is on with the user and no event for a profile link', () => {
    const profile = 'https://cal.com/natalia-pisarek';
    expect(bookingSwitch({ wlaczony: true, linkDoRezerwacji: profile })).toStrictEqual({ on: true, user: 'natalia-pisarek', link: profile });
  });

  it('stops, naming the field in English, when the calendar is on without a Cal.com link', () => {
    // Only possible when the content step, which checks the chain, was skipped.
    for (const linkDoRezerwacji of [undefined, '', 'https://cal.com/natalia?x=1']) {
      expect(() => bookingSwitch({ wlaczony: true, linkDoRezerwacji }), String(linkDoRezerwacji)).toThrow(
        /^kalendarzRezerwacji\.wlaczony is on, but kalendarzRezerwacji\.linkDoRezerwacji is not a Cal\.com link \(https:\/\/cal\.com\/<user> or https:\/\/cal\.com\/<user>\/<event>\)/,
      );
    }
  });
});

describe('bookingConnectSources', () => {
  it('allows api.cal.com only while the calendar is on', () => {
    expect(bookingConnectSources({ wlaczony: true, linkDoRezerwacji: link })).toEqual(['https://api.cal.com']);
    expect(bookingConnectSources({ wlaczony: false, linkDoRezerwacji: link })).toEqual([]);
    expect(bookingConnectSources({ wlaczony: false })).toEqual([]);
  });
});
