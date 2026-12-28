// The form's email service: Cloudflare Email Service, through the Worker's `send_email` binding
// EMAIL (wrangler.jsonc), read at request time. Import it only as '@/contact-form/email-sender':
// the test build replaces that path with tests/fakes/email-sender.ts. No content is imported here,
// because content.ts reads the service's name for the privacy policy.

import { getCloudflareContext } from '@opennextjs/cloudflare';

export type Email = {
  /** The site's own address, `formularz@<domain>`. Never the visitor's. */
  from: string;
  /** The practice's address from Dane kontaktowe. */
  to: string;
  subject: string;
  /** The visitor. Belongs in reply-to, never in the sender's address. */
  replyTo: { name: string; address: string };
  /** The plain text of the email. */
  message: string;
};

export type EmailSender = {
  /** The service's name, as the privacy policy shows it. */
  service: string;
  /** Resolves only when the service confirms the email. The caller gives up after 10 seconds. */
  send: (email: Email) => Promise<void>;
};

// Cloudflare's error codes, such as E_RECIPIENT_NOT_ALLOWED. Its error texts may hold an address.
const errorCode = /^E_[A-Z_]+$/;

/** A failed send, carrying Cloudflare's error code when there is one, and none of its text. */
function sendFailure(error: unknown): Error {
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
  if (typeof code === 'string' && errorCode.test(code)) {
    return Object.assign(new Error(`Cloudflare Email Service refused the email: ${code}.`), { code });
  }
  return new Error('Cloudflare Email Service did not confirm the email.');
}

export const emailSender: EmailSender = {
  service: 'Cloudflare Email Service',
  // Async, so that a missing binding or a missing Cloudflare context (next dev) rejects instead of throwing.
  async send({ from, to, subject, replyTo, message }) {
    try {
      const binding = getCloudflareContext().env.EMAIL;
      if (!binding) throw new Error('The EMAIL binding is missing.');
      await binding.send({
        from: { email: from, name: 'Formularz ze strony' },
        to,
        replyTo: { email: replyTo.address, name: replyTo.name },
        subject,
        text: message,
      });
    } catch (error) {
      throw sendFailure(error);
    }
  },
};
