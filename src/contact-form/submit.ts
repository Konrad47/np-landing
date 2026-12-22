import { z } from 'zod';
import type { EmailSender } from '@/contact-form/email-sender';
import { contactSchema } from '@/contact-form/schema';
import { contactFormSwitch, type FormSettings } from '@/contact-form/switch';

export type FieldErrors = { name?: string; email?: string; message?: string };

export type FormResult =
  | { status: 'sent' }
  | { status: 'invalid'; errors: FieldErrors }
  | { status: 'turnstile-failed' }
  | { status: 'sending-failed' };

type Dependencies = { settings: FormSettings; sender: EmailSender | null; fetch: typeof fetch };

/** Checks one sent form and passes it on as one email. The order of the steps matters. */
export async function submitContactForm(data: FormData, { settings, sender, fetch }: Dependencies): Promise<FormResult> {
  const activeSender = senderIfOn(settings, sender);
  if (!activeSender) return failed('refused', { status: 'sending-failed' });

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
  try {
    await activeSender.send({ subject: 'Wiadomość ze strony', replyTo: { name, address: email }, message });
  } catch {
    return failed('sending-failed', { status: 'sending-failed' });
  }
  return { status: 'sent' };
}

/** Logs a fixed code only: never a form field, an address, a token or a provider's text. */
function failed(code: string, result: FormResult): FormResult {
  console.error(`contact: ${code}`);
  return result;
}

/** Settings that would stop a build also refuse a visitor's form, for example a missing Worker secret. */
function senderIfOn(settings: FormSettings, sender: EmailSender | null): EmailSender | null {
  try {
    const form = contactFormSwitch(settings, sender);
    return form.on ? form.sender : null;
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
