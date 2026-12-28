import { z } from 'zod';
import type { Email, EmailSender } from '@/contact-form/email-sender';
import type { FormRateLimit } from '@/contact-form/rate-limit';
import { contactSchema } from '@/contact-form/schema';
import { contactFormSwitch, type FormSettings } from '@/contact-form/switch';

export type FieldErrors = { name?: string; email?: string; message?: string };

export type FormResult =
  | { status: 'sent' }
  | { status: 'invalid'; errors: FieldErrors }
  | { status: 'turnstile-failed' }
  | { status: 'rate-limited' }
  | { status: 'sending-failed' };

type Dependencies = {
  settings: FormSettings;
  sender: EmailSender | null;
  fetch: typeof fetch;
  /** The practice's address, from Dane kontaktowe. */
  recipient: string;
  rateLimit: FormRateLimit;
  /** The visitor's address (`cf-connecting-ip`), the rate limit's key. */
  visitorKey: string;
};

/** A send without a confirmation within this time counts as failed. */
const sendTimeout = 10_000;

/** Checks one sent form and passes it on as one email. The order of the steps matters. */
export async function submitContactForm(data: FormData, { settings, sender, fetch, recipient, rateLimit, visitorKey }: Dependencies): Promise<FormResult> {
  const activeSender = senderIfOn(settings, sender);
  const from = senderAddress(settings);
  if (!activeSender || !from) return failed('refused', { status: 'sending-failed' });

  // A browser may have filled the hidden field for a person, so they are told that nothing was sent.
  if (data.get('website')) return failed('trap-filled', { status: 'sending-failed' });

  const contact = contactSchema.safeParse({
    name: data.get('name'),
    email: data.get('email'),
    message: data.get('message'),
  });
  if (!contact.success) {
    const { name, email, message } = z.flattenError(contact.error).fieldErrors;
    const errors = { name: name?.[0], email: email?.[0], message: message?.[0] };
    return failed('invalid-fields', { status: 'invalid', errors });
  }

  const token = data.get('cf-turnstile-response');
  if (!(await passesTurnstile(token, settings.TURNSTILE_SECRET_KEY ?? '', fetch))) {
    return failed('turnstile-failed', { status: 'turnstile-failed' });
  }

  const { name, email, message } = contact.data;
  // After Turnstile, so that only messages that passed every check count toward the limit.
  if (!(await rateLimit.allows(visitorKey, name))) return failed('rate-limited', { status: 'rate-limited' });

  return send(activeSender, {
    from,
    to: recipient,
    subject: 'Wiadomość ze strony',
    replyTo: { name, address: email },
    message: [`Imię: ${name}`, `E-mail: ${email}`, '', message || '(bez wiadomości)'].join('\n'),
  });
}

/** One send, raced against the timeout. A failure logs Cloudflare's `E_…` code, never its text. */
async function send(sender: EmailSender, email: Email): Promise<FormResult> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<'timeout'>((resolve) => (timer = setTimeout(() => resolve('timeout'), sendTimeout)));
  try {
    const outcome = await Promise.race([sender.send(email).then(() => 'sent' as const), timeout]);
    return outcome === 'sent' ? { status: 'sent' } : failed('send-timeout', { status: 'sending-failed' });
  } catch (error) {
    const code = errorCodeOf(error);
    return failed(code ? `sending-failed ${code}` : 'sending-failed', { status: 'sending-failed' });
  } finally {
    clearTimeout(timer);
  }
}

function errorCodeOf(error: unknown): string | undefined {
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
  return typeof code === 'string' && /^E_[A-Z_]+$/.test(code) ? code : undefined;
}

/**
 * The site's own address: `formularz@` and the domain without "www.". The test build has no domain
 * and uses a reserved one. Without a domain there is no address to send from.
 */
function senderAddress(settings: FormSettings): string | null {
  if (settings.FORM_TEST_BUILD === '1') return 'formularz@test.invalid';
  if (!settings.SITE_URL) return null;
  try {
    return `formularz@${new URL(settings.SITE_URL).hostname.replace(/^www\./, '')}`;
  } catch {
    return null;
  }
}

/** Logs a fixed code only: never a form field, an address, a token or a provider's text. */
function failed(code: string, result: FormResult): FormResult {
  console.error(`contact: ${code}`);
  return result;
}

/**
 * The sender while this build has the form on (`FORM_ON`, written by next.config.ts) and the settings
 * still fit, decided by the same switch as the build. Settings that would stop a build also refuse a
 * visitor's form, for example a missing Worker secret.
 */
function senderIfOn(settings: FormSettings, sender: EmailSender | null): EmailSender | null {
  try {
    return contactFormSwitch(settings.FORM_ON === 'on', settings).on ? sender : null;
  } catch {
    return null;
  }
}

/** Anything but a clear success within 5 seconds is a failure. */
async function passesTurnstile(token: FormDataEntryValue | null, secret: string, fetch: typeof globalThis.fetch): Promise<boolean> {
  if (typeof token !== 'string' || !token) return false;
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(5000),
    });
    const result = (await response.json()) as { success?: unknown } | null;
    return response.ok && result?.success === true;
  } catch {
    return false;
  }
}
