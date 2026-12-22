import type { EmailSender } from '@/contact-form/email-sender';

export type FormSettings = {
  SITE_URL?: string;
  CONTACT_FORM?: string;
  FORM_TEST_BUILD?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
};

export type ContactFormSwitch = { on: false } | { on: true; siteKey: string; sender: EmailSender };

/**
 * The settings of this build. Each name is written out, because Next replaces only
 * `process.env.NAME` with the value from the build. The secret key is not in the build:
 * on the server it comes from the Worker's secrets.
 */
export function formSettings(): FormSettings {
  return {
    SITE_URL: process.env.SITE_URL,
    CONTACT_FORM: process.env.CONTACT_FORM,
    FORM_TEST_BUILD: process.env.FORM_TEST_BUILD,
    TURNSTILE_SITE_KEY: process.env.TURNSTILE_SITE_KEY,
    TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
  };
}

/** Reads CONTACT_FORM: empty or "off" is off, "on" is on, anything else stops the build. */
export function isFormOn(value: string | undefined): boolean {
  if (!value || value === 'off') return false;
  if (value === 'on') return true;
  throw new Error(`CONTACT_FORM must be empty, "off" or "on", not "${value}".`);
}

// Turnstile's official test keys: a digit, "x" and a row of zeros. Real keys begin with "0x4".
const isTestKey = (key: string) => /^[1-9]x0{20}/.test(key);

/** Decides whether the form is on. Throws, naming the reason, when the settings do not fit together. */
export function contactFormSwitch(settings: FormSettings, sender: EmailSender | null): ContactFormSwitch {
  const { TURNSTILE_SITE_KEY: siteKey, TURNSTILE_SECRET_KEY: secretKey } = settings;
  const testBuild = settings.FORM_TEST_BUILD === '1';

  if (testBuild && settings.SITE_URL) {
    throw new Error('FORM_TEST_BUILD=1 cannot be used with a domain. Leave SITE_URL empty.');
  }
  if (testBuild && [siteKey, secretKey].some((key) => key && !isTestKey(key))) {
    throw new Error('FORM_TEST_BUILD=1 cannot be used with a real Turnstile key.');
  }
  if (!isFormOn(settings.CONTACT_FORM)) return { on: false };

  if (!sender || !siteKey || !secretKey) {
    const missing = [
      ...(sender ? [] : ['an email sender (src/contact-form/email-sender.ts)']),
      ...(siteKey ? [] : ['TURNSTILE_SITE_KEY']),
      ...(secretKey ? [] : ['TURNSTILE_SECRET_KEY']),
    ];
    throw new Error(`CONTACT_FORM is on, but these are missing: ${missing.join(', ')}.`);
  }
  if (!testBuild && (isTestKey(siteKey) || isTestKey(secretKey))) {
    throw new Error('CONTACT_FORM is on with a Turnstile test key. Use the real keys.');
  }
  return { on: true, siteKey, sender };
}
