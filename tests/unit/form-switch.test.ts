import { afterEach, describe, expect, it, vi } from 'vitest';
import { contactFormSwitch, type FormSettings } from '@/contact-form/switch';

const testKeys = {
  TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
  TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA',
};
const ready: FormSettings = {
  SITE_URL: 'https://example.pl',
  TURNSTILE_SITE_KEY: '0x4AAAAAAAsitekey',
  TURNSTILE_SECRET_KEY: '0x4AAAAAAAsecretkey',
};
const testBuild: FormSettings = { FORM_TEST_BUILD: '1', ...testKeys };

describe('contactFormSwitch', () => {
  it('is off while the Studio switch is off, also with everything present', () => {
    expect(contactFormSwitch(false, ready)).toEqual({ on: false, reason: 'studio-off' });
    expect(contactFormSwitch(false, {})).toEqual({ on: false, reason: 'studio-off' });
  });

  it('is on when everything is present, and does not hand out the secret key', () => {
    expect(contactFormSwitch(true, ready)).toEqual({ on: true, siteKey: '0x4AAAAAAAsitekey' });
    // The test build needs no domain.
    expect(contactFormSwitch(true, testBuild)).toEqual({ on: true, siteKey: testKeys.TURNSTILE_SITE_KEY });
  });

  it.each<[string, FormSettings, string[]]>([
    ['no domain', { ...ready, SITE_URL: '' }, ['SITE_URL']],
    ['no site key', { ...ready, TURNSTILE_SITE_KEY: '' }, ['TURNSTILE_SITE_KEY']],
    ['no secret key', { ...ready, TURNSTILE_SECRET_KEY: undefined }, ['TURNSTILE_SECRET_KEY']],
    ['nothing at all', {}, ['SITE_URL', 'TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY']],
    ['a test build without keys', { FORM_TEST_BUILD: '1' }, ['TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY']],
  ])('keeps the card, naming what is missing, with %s', (_, settings, missing) => {
    expect(contactFormSwitch(true, settings)).toEqual({ on: false, reason: 'missing', missing });
  });

  it.each<[string, boolean, FormSettings, RegExp]>([
    ['a test site key in a normal build', true, { ...ready, TURNSTILE_SITE_KEY: '3x00000000000000000000FF' }, /test key/],
    ['a test secret key in a normal build', true, { ...ready, TURNSTILE_SECRET_KEY: '2x0000000000000000000000000000000AA' }, /test key/],
    ['a test build with a domain', false, { ...testBuild, SITE_URL: 'https://example.pl' }, /SITE_URL/],
    ['a test build with a real site key', false, { ...testBuild, TURNSTILE_SITE_KEY: ready.TURNSTILE_SITE_KEY }, /real Turnstile key/],
    ['a test build with a real secret key', true, { ...testBuild, TURNSTILE_SECRET_KEY: ready.TURNSTILE_SECRET_KEY }, /real Turnstile key/],
  ])('stops with %s', (_, studioOn, settings, message) => {
    expect(() => contactFormSwitch(studioOn, settings)).toThrow(message);
  });
});

describe('next.config.ts', () => {
  /**
   * Loads the config with these settings, and with the Kontakt document's form switch as given. `changes`
   * stores other fields in the content, by document, as the Studio would.
   */
  async function loadConfig(settings: FormSettings & { FORM_ON?: string }, studioOn = false, changes: Record<string, Record<string, unknown>> = {}) {
    const all = { SITE_URL: '', FORM_ON: '', FORM_TEST_BUILD: '', TURNSTILE_SITE_KEY: '', TURNSTILE_SECRET_KEY: '' };
    for (const [name, value] of Object.entries({ ...all, ...settings })) vi.stubEnv(name, value);
    vi.resetModules();
    vi.doMock('node:fs', async (importOriginal) => {
      const fs = await importOriginal<typeof import('node:fs')>();
      const readFileSync = ((file: Parameters<typeof fs.readFileSync>[0], ...rest: unknown[]) => {
        const text = (fs.readFileSync as (...args: unknown[]) => string | Buffer)(file, ...rest);
        if (!String(file).endsWith('content.generated.json')) return text;
        const content = JSON.parse(String(text));
        const changed = Object.fromEntries(Object.entries(changes).map(([document, values]) => [document, { ...content[document], ...values }]));
        return JSON.stringify({ ...content, ...changed, kontakt: { ...content.kontakt, formularzWlaczony: studioOn } });
      }) as typeof fs.readFileSync;
      return { ...fs, default: { ...fs, readFileSync }, readFileSync };
    });
    try {
      const { default: config } = await import('../../next.config.ts');
      return { config, headers: JSON.stringify(await config.headers!()) };
    } finally {
      vi.doUnmock('node:fs');
    }
  }

  afterEach(() => vi.unstubAllEnvs());

  it('writes FORM_ON from the Studio switch, allows Turnstile only then, and never writes the secret key into the build', async () => {
    const off = await loadConfig(ready);
    expect(off.headers).not.toContain('challenges.cloudflare.com');
    // The seed keeps the booking calendar off: no Cal.com source, and the calendar's code stays out.
    expect(off.headers).not.toContain('api.cal.com');
    expect(off.config.env).toEqual({
      SITE_URL: 'https://example.pl',
      FORM_ON: '',
      FORM_TEST_BUILD: '',
      TURNSTILE_SITE_KEY: '0x4AAAAAAAsitekey',
      BOOKING_CALENDAR: '',
    });

    const { config, headers } = await loadConfig(ready, true);
    expect(headers).toContain("script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com;");
    expect(headers).toContain("frame-src 'self' https://challenges.cloudflare.com;");
    expect(config.env).toEqual({
      SITE_URL: 'https://example.pl',
      FORM_ON: 'on',
      FORM_TEST_BUILD: '',
      TURNSTILE_SITE_KEY: '0x4AAAAAAAsitekey',
      BOOKING_CALENDAR: '',
    });
    expect(Object.keys(config.env ?? {})).not.toContain('CONTACT_FORM');
    expect(JSON.stringify(config)).not.toContain('0x4AAAAAAAsecretkey');
  });

  it('keeps the form off, and the build going, when the switch is on before the domain or a key exists', async () => {
    for (const settings of [{ ...ready, SITE_URL: '' }, { ...ready, TURNSTILE_SECRET_KEY: '' }, {}]) {
      const { config, headers } = await loadConfig(settings, true);
      expect(config.env?.FORM_ON).toBe('');
      expect(headers).not.toContain('challenges.cloudflare.com');
    }
  });

  it('ignores a FORM_ON from the environment: only the Studio switch turns the form on', async () => {
    const { config, headers } = await loadConfig({ ...ready, FORM_ON: 'on' });
    expect(config.env?.FORM_ON).toBe('');
    expect(headers).not.toContain('challenges.cloudflare.com');
  });

  it('uses the stand-ins only in the test build', async () => {
    expect((await loadConfig(ready, true)).config.turbopack).not.toHaveProperty('resolveAlias');
    const test = await loadConfig(testBuild, true);
    expect(test.config.turbopack?.resolveAlias).toEqual({
      '@/contact-form/email-sender': './tests/fakes/email-sender.ts',
      '@/contact-form/rate-limit': './tests/fakes/rate-limit.ts',
    });
    expect(test.config.env?.FORM_ON).toBe('on');
  });

  it('loads the calendar and allows Cal.com only while the calendar is on and Terminy is shown', async () => {
    const calendarOn = { kalendarzRezerwacji: { wlaczony: true, linkDoRezerwacji: 'https://cal.com/test-gabinet' } };
    const shown = await loadConfig(ready, false, calendarOn);
    expect(shown.config.env?.BOOKING_CALENDAR).toBe('on');
    expect(shown.headers).toContain("connect-src 'self' https://api.cal.com;");

    const hidden = await loadConfig(ready, false, { ...calendarOn, terminy: { wlaczony: false } });
    expect(hidden.config.env?.BOOKING_CALENDAR).toBe('');
    expect(hidden.headers).not.toContain('api.cal.com');
  });
});
