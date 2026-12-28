import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import newTexts from '../fixtures/new-texts.json';
import { textOf } from './text-of';

const formVariables = ['FORM_ON', 'TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY', 'SITE_URL'];
const savedVariables: Record<string, string | undefined> = Object.fromEntries(
  formVariables.map((name) => [name, process.env[name]]),
);

// Loads the page again with the real email sender. The keys are made-up values in the shape of real
// Turnstile keys; they are never sent anywhere.
async function loadPage() {
  vi.resetModules();
  return import('@/app/prywatnosc/page');
}

/** The build as next.config.ts writes it with the Studio switch on, the domain and both keys. */
function turnOnForm() {
  process.env.FORM_ON = 'on';
  process.env.SITE_URL = 'https://example.test';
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
  vi.doUnmock('@/content/content');
  vi.resetModules();
});

describe('privacy page', () => {
  it('shows the first version of the text when the form is off', async () => {
    const { default: Page } = await loadPage();

    expect(textOf(renderToStaticMarkup(<Page />))).toEqual(newTexts.privacyWithoutForm);
  });

  it('shows the second version when the form is on, naming Cloudflare Email Service', async () => {
    turnOnForm();
    const { default: Page } = await loadPage();

    expect(textOf(renderToStaticMarkup(<Page />))).toEqual(newTexts.privacyWithForm);
    expect(newTexts.privacyWithForm.join('\n')).toContain('usługa Cloudflare Email Service.');
  });

  it.each([
    ['the build has the form off, with the domain and both keys present', { FORM_ON: '' }],
    ['the form is on in the build, but the domain is missing', { SITE_URL: '' }],
    ['the form is on in the build, but the secret key is missing', { TURNSTILE_SECRET_KEY: '' }],
  ])('keeps the first version when %s', async (_, changed) => {
    turnOnForm();
    Object.assign(process.env, changed);
    const { default: Page } = await loadPage();

    expect(textOf(renderToStaticMarkup(<Page />))).toEqual(newTexts.privacyWithoutForm);
  });

  it('adds the booking part after the whole chosen text while the calendar is on', async () => {
    vi.doMock('@/content/content', async (importOriginal) => {
      const original = await importOriginal<typeof import('@/content/content')>();
      return {
        ...original,
        kalendarzRezerwacji: { ...original.kalendarzRezerwacji, wlaczony: true, linkDoRezerwacji: 'https://cal.com/test-gabinet/konsultacja-online' },
      };
    });
    const { default: Page } = await loadPage();

    const lines = textOf(renderToStaticMarkup(<Page />));
    const chosen = newTexts.privacyWithoutForm;

    expect(lines.slice(0, chosen.length)).toEqual(chosen);
    expect(lines[chosen.length]).toBe('Rezerwacja i płatność online');
    expect(lines.length).toBeGreaterThan(chosen.length + 1);
  });

  it('is always noindex and has no canonical link, with or without a domain', async () => {
    const withoutDomain = (await loadPage()).metadata;
    process.env.SITE_URL = 'https://example.test';
    const withDomain = (await loadPage()).metadata;

    for (const metadata of [withoutDomain, withDomain]) {
      expect(metadata.robots).toEqual({ index: false, follow: false });
      expect(metadata.alternates?.canonical).toBeUndefined();
    }
  });
});
