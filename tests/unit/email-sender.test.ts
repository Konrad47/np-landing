import { afterEach, describe, expect, it, vi } from 'vitest';
import { emailSender, type Email } from '@/contact-form/email-sender';

const context = vi.hoisted(() => ({ env: {} as Record<string, unknown> }));
vi.mock('@opennextjs/cloudflare', () => ({ getCloudflareContext: () => context }));

const email: Email = {
  from: 'formularz@example.pl',
  to: 'gabinet@example.pl',
  subject: 'Wiadomość ze strony',
  replyTo: { name: 'Anna', address: 'anna@example.org' },
  message: 'Imię: Anna\nE-mail: anna@example.org\n\nDzień dobry',
};

/** A binding call that fails the way the Workers runtime reports it: an Error with a code. */
const refusal = (code: string) => Object.assign(new Error('Recipient anna@example.org is not allowed'), { code });

afterEach(() => {
  context.env = {};
});

describe('the Cloudflare Email Service sender', () => {
  it('is always there, under the name the privacy policy shows', () => {
    expect(emailSender.service).toBe('Cloudflare Email Service');
  });

  it('sends one email through the EMAIL binding, the visitor only as reply-to', async () => {
    const send = vi.fn(async () => ({ messageId: 'id' }));
    context.env = { EMAIL: { send } };
    await expect(emailSender.send(email)).resolves.toBeUndefined();
    expect(send.mock.calls).toEqual([
      [
        {
          from: { email: 'formularz@example.pl', name: 'Formularz ze strony' },
          to: 'gabinet@example.pl',
          replyTo: { email: 'anna@example.org', name: 'Anna' },
          subject: 'Wiadomość ze strony',
          text: 'Imię: Anna\nE-mail: anna@example.org\n\nDzień dobry',
        },
      ],
    ]);
  });

  it('rejects a refused send, carrying only an E_… code and none of the provider text', async () => {
    context.env = { EMAIL: { send: vi.fn(async () => Promise.reject(refusal('E_RECIPIENT_NOT_ALLOWED'))) } };
    const error = await emailSender.send(email).catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(Error);
    expect(error).toHaveProperty('code', 'E_RECIPIENT_NOT_ALLOWED');
    expect(String((error as Error).message)).not.toContain('anna@example.org');
  });

  it.each([
    ['a code of another shape', refusal('recipient anna@example.org')],
    ['a TypeError', new TypeError('send is not a function')],
  ])('rejects without a code on %s', async (_, thrown) => {
    context.env = { EMAIL: { send: vi.fn(async () => Promise.reject(thrown)) } };
    const error = await emailSender.send(email).catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toHaveProperty('code');
    expect(String((error as Error).message)).not.toContain('anna@example.org');
  });

  it('rejects without the binding, and does not throw while called', async () => {
    let sending: Promise<void> | undefined;
    expect(() => (sending = emailSender.send(email))).not.toThrow();
    await expect(sending).rejects.toBeInstanceOf(Error);
  });
});
