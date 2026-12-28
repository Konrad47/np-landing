// Read by next.config.ts and scripts/form-state.ts at load, so it imports nothing.

export type FormSettings = {
  SITE_URL?: string;
  /** "on" when next.config.ts found the Studio switch on with the domain and both keys; "" otherwise. */
  FORM_ON?: string;
  FORM_TEST_BUILD?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
};

export type ContactFormSwitch =
  | { on: false; reason: 'studio-off' }
  | { on: false; reason: 'missing'; missing: string[] }
  | { on: true; siteKey: string };

/**
 * The settings of this build. Each name is written out, because Next replaces only
 * `process.env.NAME` with the value from the build. The secret key is not in the build:
 * on the server it comes from the Worker's secrets.
 */
export function formSettings(): FormSettings {
  return {
    SITE_URL: process.env.SITE_URL,
    FORM_ON: process.env.FORM_ON,
    FORM_TEST_BUILD: process.env.FORM_TEST_BUILD,
    TURNSTILE_SITE_KEY: process.env.TURNSTILE_SITE_KEY,
    TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
  };
}

// Turnstile's official test keys: a digit, "x" and a row of zeros. Real keys begin with "0x4".
const isTestKey = (key: string) => /^[1-9]x0{20}/.test(key);

/**
 * Decides whether the form is on: the Studio switch (`studioOn`), then the domain and both Turnstile
 * keys. A missing one keeps the contact card and is named, so the build goes on. Settings that do not
 * fit together throw, naming the reason.
 */
export function contactFormSwitch(studioOn: boolean, settings: FormSettings): ContactFormSwitch {
  const { TURNSTILE_SITE_KEY: siteKey, TURNSTILE_SECRET_KEY: secretKey } = settings;
  const testBuild = settings.FORM_TEST_BUILD === '1';

  if (testBuild && settings.SITE_URL) {
    throw new Error('FORM_TEST_BUILD=1 cannot be used with a domain. Leave SITE_URL empty.');
  }
  if (testBuild && [siteKey, secretKey].some((key) => key && !isTestKey(key))) {
    throw new Error('FORM_TEST_BUILD=1 cannot be used with a real Turnstile key.');
  }
  if (!studioOn) return { on: false, reason: 'studio-off' };

  // The test build has no domain: it sends from a reserved one.
  const missing = [
    ...(settings.SITE_URL || testBuild ? [] : ['SITE_URL']),
    ...(siteKey ? [] : ['TURNSTILE_SITE_KEY']),
    ...(secretKey ? [] : ['TURNSTILE_SECRET_KEY']),
  ];
  if (!siteKey || !secretKey || missing.length > 0) return { on: false, reason: 'missing', missing };
  if (!testBuild && (isTestKey(siteKey) || isTestKey(secretKey))) {
    throw new Error('The contact form is on with a Turnstile test key. Use the real keys.');
  }
  return { on: true, siteKey };
}
