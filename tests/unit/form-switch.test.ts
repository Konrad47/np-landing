import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EmailSender } from '@/contact-form/email-sender';
import { contactFormSwitch, type FormSettings } from '@/contact-form/switch';

const sender: EmailSender = { service: 'Test', send: async () => {} };
const testKeys = {
  TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
  TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA',
};
const on: FormSettings = {
  CONTACT_FORM: 'on',
  TURNSTILE_SITE_KEY: '0x4AAAAAAAsitekey',
  TURNSTILE_SECRET_KEY: '0x4AAAAAAAsecretkey',
};
const testBuild: FormSettings = { CONTACT_FORM: 'on', FORM_TEST_BUILD: '1', ...testKeys };

describe('contactFormSwitch', () => {
  it.each<[string, FormSettings]>([
    ['no setting', {}],
    ['an empty setting', { CONTACT_FORM: '' }],
    ['"off", also with everything else present', { ...on, CONTACT_FORM: 'off' }],
  ])('is off with %s', (_, settings) => {
    expect(contactFormSwitch(settings, sender)).toEqual({ on: false });
  });

  it('is on when everything is present, and does not hand out the secret key', () => {
    expect(contactFormSwitch(on, sender)).toEqual({ on: true, siteKey: '0x4AAAAAAAsitekey', sender });
    expect(contactFormSwitch(testBuild, sender)).toEqual({ on: true, siteKey: testKeys.TURNSTILE_SITE_KEY, sender });
  });

  it.each<[string, FormSettings, EmailSender | null, RegExp]>([
    ['an unknown value', { CONTACT_FORM: 'true' }, sender, /CONTACT_FORM must be/],
    ['no sender', on, null, /missing: an email sender/],
    ['no site key', { ...on, TURNSTILE_SITE_KEY: '' }, sender, /missing: TURNSTILE_SITE_KEY\.$/],
    ['no secret key', { ...on, TURNSTILE_SECRET_KEY: undefined }, sender, /missing: TURNSTILE_SECRET_KEY\.$/],
    ['nothing but "on"', { CONTACT_FORM: 'on' }, null, /email sender.*TURNSTILE_SITE_KEY.*TURNSTILE_SECRET_KEY/],
    ['a test site key in a normal build', { ...on, TURNSTILE_SITE_KEY: '3x00000000000000000000FF' }, sender, /test key/],
    ['a test secret key in a normal build', { ...on, TURNSTILE_SECRET_KEY: '2x0000000000000000000000000000000AA' }, sender, /test key/],
    ['a test build with a domain', { ...testBuild, SITE_URL: 'https://example.pl' }, sender, /SITE_URL/],
    ['a test build with a real site key', { ...testBuild, TURNSTILE_SITE_KEY: on.TURNSTILE_SITE_KEY }, sender, /real Turnstile key/],
    ['a test build with a real secret key', { ...testBuild, TURNSTILE_SECRET_KEY: on.TURNSTILE_SECRET_KEY }, sender, /real Turnstile key/],
  ])('stops with %s', (_, settings, emailSender, message) => {
    expect(() => contactFormSwitch(settings, emailSender)).toThrow(message);
  });
});

describe('next.config.ts', () => {
  async function loadConfig(settings: FormSettings) {
    const all = { SITE_URL: '', CONTACT_FORM: '', FORM_TEST_BUILD: '', TURNSTILE_SITE_KEY: '', TURNSTILE_SECRET_KEY: '' };
    for (const [name, value] of Object.entries({ ...all, ...settings })) vi.stubEnv(name, value);
    vi.resetModules();
    const { default: config } = await import('../../next.config.ts');
    return { config, headers: JSON.stringify(await config.headers!()) };
  }

  afterEach(() => vi.unstubAllEnvs());

  it('allows Turnstile only with the form on, and never writes the secret key into the build', async () => {
    const off = await loadConfig({});
    expect(off.headers).not.toContain('challenges.cloudflare.com');
    // The seed keeps the booking calendar off: no Cal.com source, and the calendar's code stays out.
    expect(off.headers).not.toContain('api.cal.com');
    expect(off.config.env?.BOOKING_CALENDAR).toBe('');

    const { config, headers } = await loadConfig(on);
    expect(headers).toContain("script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com;");
    expect(headers).toContain("frame-src 'self' https://challenges.cloudflare.com;");
    expect(config.env).toEqual({
      SITE_URL: '',
      CONTACT_FORM: 'on',
      FORM_TEST_BUILD: '',
      TURNSTILE_SITE_KEY: '0x4AAAAAAAsitekey',
      BOOKING_CALENDAR: '',
    });
    expect(JSON.stringify(config)).not.toContain('0x4AAAAAAAsecretkey');
    await expect(loadConfig({ CONTACT_FORM: 'yes' })).rejects.toThrow(/CONTACT_FORM must be/);
  });

  it('uses the stand-in sender only in the test build', async () => {
    expect((await loadConfig(on)).config.turbopack).not.toHaveProperty('resolveAlias');
    expect((await loadConfig(testBuild)).config.turbopack?.resolveAlias).toEqual({
      '@/contact-form/email-sender': './tests/fakes/email-sender.ts',
    });
  });
});
