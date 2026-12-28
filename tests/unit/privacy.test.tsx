import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import newTexts from '../fixtures/new-texts.json';
import { textOf } from './text-of';

const formVariables = ['CONTACT_FORM', 'TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY', 'SITE_URL'];
const savedVariables: Record<string, string | undefined> = Object.fromEntries(
  formVariables.map((name) => [name, process.env[name]]),
);

// Loads the page again with the given email sender (or none). The keys are made-up values in the
// shape of real Turnstile keys; they are never sent anywhere.
async function loadPage(service: string | null) {
  vi.resetModules();
  vi.doMock('@/contact-form/email-sender', () => ({
    emailSender: service === null ? null : { service, send: async () => {} },
  }));
  return import('@/app/prywatnosc/page');
}

function turnOnForm() {
  process.env.CONTACT_FORM = 'on';
  process.env.TURNSTILE_SITE_KEY = '0x4AAAAAAAAAAAAAAAAAAAAA';
  process.env.TURNSTILE_SECRET_KEY = '0x4BBBBBBBBBBBBBBBBBBBBB';
}

beforeEach(() => {
  for (const name of formVariables) delete process.env[name];
});

afterEach(() => {
  for (const name of formVariables) {
    const value = savedVariables[name];
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  vi.doUnmock('@/contact-form/email-sender');
  vi.doUnmock('@/content/content');
  vi.resetModules();
});

describe('privacy page', () => {
  it('shows the first version of the text when the form is off', async () => {
    const { default: Page } = await loadPage(null);

    expect(textOf(renderToStaticMarkup(<Page />))).toEqual(newTexts.privacyWithoutForm);
  });

  it('shows the second version when the form is on, with the email service named by the sender', async () => {
    turnOnForm();
    const { default: Page } = await loadPage('Testowa Poczta');
    const expected = newTexts.privacyWithForm.map((line) => line.replace('{nazwa usługi pocztowej}', 'Testowa Poczta'));

    expect(textOf(renderToStaticMarkup(<Page />))).toEqual(expected);
  });

  it('adds the booking part after the whole chosen text while the calendar is on', async () => {
    vi.doMock('@/content/content', async (importOriginal) => {
      const original = await importOriginal<typeof import('@/content/content')>();
      return {
        ...original,
        kalendarzRezerwacji: { ...original.kalendarzRezerwacji, wlaczony: true, linkDoRezerwacji: 'https://cal.com/test-gabinet/konsultacja-online' },
      };
    });
    const { default: Page } = await loadPage(null);

    const lines = textOf(renderToStaticMarkup(<Page />));
    const chosen = newTexts.privacyWithoutForm;

    expect(lines.slice(0, chosen.length)).toEqual(chosen);
    expect(lines[chosen.length]).toBe('Rezerwacja i płatność online');
    expect(lines.length).toBeGreaterThan(chosen.length + 1);
  });

  it('is always noindex and has no canonical link, with or without a domain', async () => {
    const withoutDomain = (await loadPage(null)).metadata;
    process.env.SITE_URL = 'https://example.test';
    const withDomain = (await loadPage(null)).metadata;

    for (const metadata of [withoutDomain, withDomain]) {
      expect(metadata.robots).toEqual({ index: false, follow: false });
      expect(metadata.alternates?.canonical).toBeUndefined();
    }
  });
});
