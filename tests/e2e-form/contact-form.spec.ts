import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { emailSender, failingName } from '../fakes/email-sender';
import { limitReachedName } from '../fakes/rate-limit';

const root = join(import.meta.dirname, '../..');
const texts = JSON.parse(readFileSync(join(root, 'tests/fixtures/new-texts.json'), 'utf8')) as {
  form: Record<string, string>;
  privacyWithForm: string[];
};
const text = (key: string): string => {
  const value = texts.form[key];
  if (value === undefined) throw new Error(`No text "${key}" in new-texts.json`);
  return value;
};

const turnstile = 'https://challenges.cloudflare.com/**';
const visitor = { name: 'Testowa Osoba', email: 'osoba@example.com', message: 'Pierwszy wiersz\nDrugi wiersz' };

function parts(page: Page) {
  const form = page.locator('#kontakt form');
  return {
    form,
    name: form.getByLabel(text('nameLabel')),
    email: form.getByLabel(text('emailLabel')),
    message: form.getByLabel(text('messageLabel')),
    trap: form.locator('input[name="website"]'),
    token: form.locator('input[name="cf-turnstile-response"]'),
    button: form.locator('button[type="submit"]'),
    status: form.getByRole('status'),
  };
}
type Form = ReturnType<typeof parts>;

async function fill(form: Form, values: Partial<typeof visitor> = {}) {
  const { name, email, message } = { ...visitor, ...values };
  await form.name.fill(name);
  await form.email.fill(email);
  await form.message.fill(message);
}

const checked = (form: Form) => expect(form.token, 'Turnstile gave a token').not.toHaveValue('');

/** Sends the form and waits for Turnstile's next check: a token works once, so each answer must renew it. */
async function sendAndRenew(page: Page, form: Form) {
  await checked(form);
  const renewed = page.waitForRequest((request) => request.isNavigationRequest() && request.url().startsWith('https://challenges.cloudflare.com/'));
  await form.button.click();
  await renewed;
}

async function expectTyped(form: Form, values: Partial<typeof visitor> = {}) {
  const { name, email, message } = { ...visitor, ...values };
  await expect(form.name).toHaveValue(name);
  await expect(form.email).toHaveValue(email);
  await expect(form.message).toHaveValue(message);
}

async function expectFailure(form: Form, key: 'sendingFailed' | 'turnstileFailed') {
  await expect(form.status).toHaveText(text(key));
  await expect(form.status.getByRole('link', { name: '+48 731 003 886' })).toHaveAttribute('href', 'tel:+48731003886');
  await expect(form.status.getByRole('link', { name: 'natalia.pisarek.psycholog@gmail.com' })).toHaveAttribute(
    'href',
    'mailto:natalia.pisarek.psycholog@gmail.com',
  );
}

test('the build under test contains the markers of the stand-in sender and the stand-in rate limit', () => {
  const folder = join(root, '.open-next');
  const files = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
  const contents = files.map((file) => readFileSync(join(file.parentPath, file.name)));
  for (const marker of [failingName, limitReachedName])
    expect(contents.some((content) => content.includes(marker)), marker).toBe(true);
});

test('a sent form shows the thank-you message and is emptied', async ({ page }) => {
  await page.goto('/');
  const form = parts(page);
  await fill(form);
  await checked(form);

  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('/', async (route) => {
    await held;
    await route.continue();
  });
  await expect(form.button).toHaveText(text('button'));
  await form.button.click();
  await expect(form.button).toHaveText(text('sending'));
  await expect(form.button).toBeDisabled();
  await expect(form.status).toBeEmpty();
  release();

  await expect(form.status).toHaveText(text('sent'));
  await expectTyped(form, { name: '', email: '', message: '' });
  await expect(form.button).toHaveText(text('button'));
  await expect(form.button).toBeEnabled();
});

test('each wrong field is marked and linked to its message, the first one gets focus, and typed text stays', async ({ page }) => {
  await page.goto('/');
  const form = parts(page);
  const long = 'a'.repeat(701);
  await fill(form, { name: ' ', email: 'osoba@example', message: '' });
  // The field itself stops typing at 700 characters, so the longer text is set directly.
  await form.message.evaluate((field: HTMLTextAreaElement, value) => (field.value = value), long);
  await sendAndRenew(page, form);

  await expect(form.status).toHaveText(text('checkFields'));
  await expect(form.name).toBeFocused();
  for (const [field, key] of [[form.name, 'nameEmpty'], [form.email, 'emailWrong'], [form.message, 'messageTooLong']] as const) {
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toHaveAccessibleDescription(new RegExp(`${text(key)}$`));
    await expect(form.form.getByText(text(key))).toBeVisible();
  }
  await expect(form.message).toHaveAccessibleDescription(new RegExp(`^${text('hint').slice(0, 30)}`));
  await expectTyped(form, { name: ' ', email: 'osoba@example', message: long });

  await form.name.fill(visitor.name);
  await sendAndRenew(page, form);
  await expect(form.email).toBeFocused();
  await expect(form.name).toHaveAttribute('aria-invalid', 'false');
  await expect(form.form.getByText(text('nameEmpty'))).toHaveCount(0);
  await expectTyped(form, { email: 'osoba@example', message: long });
});

test('after a failed sending or a lost connection the text stays, phone and email show, and a second try works', async ({ page }) => {
  await page.goto('/');
  const form = parts(page);
  const secondTry = async () => {
    await checked(form);
    await form.button.click();
    await expect(form.status).toHaveText(text('sent'));
  };

  await test.step('the sender fails', async () => {
    await fill(form, { name: failingName });
    await sendAndRenew(page, form);
    await expectFailure(form, 'sendingFailed');
    await expectTyped(form, { name: failingName });
    await form.name.fill(visitor.name);
    await secondTry();
  });

  await test.step('the trap field is filled', async () => {
    await fill(form);
    await form.trap.evaluate((field: HTMLInputElement) => (field.value = 'https://example.com'));
    await sendAndRenew(page, form);
    await expectFailure(form, 'sendingFailed');
    await expectTyped(form);
    await form.trap.evaluate((field: HTMLInputElement) => (field.value = ''));
    await secondTry();
  });

  await test.step('the connection is lost', async () => {
    await fill(form);
    await page.route('/', (route) => route.abort('internetdisconnected'));
    await sendAndRenew(page, form);
    await expectFailure(form, 'sendingFailed');
    await expectTyped(form);
    await page.unroute('/');
    await secondTry();
  });

  await test.step('the page is older than the published version', async () => {
    await fill(form);
    await page.route('/', (route) => route.continue({ headers: { ...route.request().headers(), 'next-action': '0'.repeat(42) } }));
    await sendAndRenew(page, form);
    await expectFailure(form, 'sendingFailed');
    await expectTyped(form);
    await page.unroute('/');
    await secondTry();
  });
});

test('rate-limited: past the limit the form says so with the phone, keeps the typed text, and a second try works', async ({ page }) => {
  await page.goto('/');
  const form = parts(page);
  await fill(form, { name: limitReachedName });
  await sendAndRenew(page, form);

  await expect(form.status).toHaveText(text('rateLimited'));
  await expect(form.status.getByRole('link', { name: '+48 731 003 886' })).toHaveAttribute('href', 'tel:+48731003886');
  await expectTyped(form, { name: limitReachedName });

  await form.name.fill(visitor.name);
  await checked(form);
  await form.button.click();
  await expect(form.status).toHaveText(text('sent'));
});

test('with the Turnstile script blocked the form shows its own message with phone and email', async ({ page }) => {
  await page.route(turnstile, (route) => route.abort('blockedbyclient'));
  await page.goto('/');
  const form = parts(page);
  await fill(form);
  await form.button.click();
  await expectFailure(form, 'turnstileFailed');
  await expectTyped(form);
});

test('the contact section has no accessibility violations and the page causes no CSP error', async ({ page }) => {
  await page.addInitScript(() => {
    const blocked: string[] = [];
    Object.assign(window, { blocked });
    document.addEventListener('securitypolicyviolation', (event) => blocked.push(`${event.effectiveDirective} ${event.blockedURI}`));
  });
  // Without the rise-in, which is half transparent while axe measures the contrast.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const form = parts(page);
  await checked(form);
  // Turnstile's own frame is Cloudflare's document, not part of this site.
  const violations = async () => (await new AxeBuilder({ page }).include('#kontakt').exclude('#kontakt iframe').analyze()).violations;
  expect(await violations()).toEqual([]);

  await fill(form, { name: '', email: 'osoba' });
  await sendAndRenew(page, form);
  await expect(form.status).toHaveText(text('checkFields'));
  expect(await violations()).toEqual([]);

  expect(await page.evaluate(() => (window as unknown as { blocked: string[] }).blocked)).toEqual([]);
});

test('the privacy page shows the version for a form that is on', async ({ page }) => {
  await page.goto('/prywatnosc');
  for (const line of texts.privacyWithForm) {
    // The fixture names the real service; the test build's stand-in sender gives its own name.
    const expected = line.replace('usługa Cloudflare Email Service.', `usługa ${emailSender.service}.`);
    await expect(page.getByText(expected, { exact: true }).first()).toBeVisible();
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the notice shows in place of the form', async ({ page }) => {
    await page.goto('/');
    // By element, because Playwright's text search leaves out <noscript>.
    const notice = page.locator('#kontakt noscript p');
    await expect(notice).toBeVisible();
    await expect(notice).toHaveText(text('noScript'));
    await expect(page.locator('#kontakt button')).toBeHidden();
    await expect(page.locator('#kontakt').getByRole('link', { name: '+48 731 003 886' })).toBeVisible();
  });
});
