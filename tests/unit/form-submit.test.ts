import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendContactForm } from '@/contact-form/action';
import type { Email, EmailSender } from '@/contact-form/email-sender';
import { submitContactForm } from '@/contact-form/submit';
import type { FormSettings } from '@/contact-form/switch';
import { emailSender as standIn, failingName } from '../fakes/email-sender';
import texts from '../fixtures/new-texts.json';

const settings: FormSettings = {
  CONTACT_FORM: 'on',
  TURNSTILE_SITE_KEY: '0x4AAAAAAAsitekey',
  TURNSTILE_SECRET_KEY: '0x4AAAAAAAsecretkey',
};
const valid = {
  name: ' Anna ',
  email: 'anna@example.org',
  message: 'Dzień dobry',
  website: '',
  'cf-turnstile-response': 'token-123',
};
const { form } = texts;

function setUp() {
  const steps: string[] = [];
  const verify = vi.fn<typeof fetch>(async () => {
    steps.push('turnstile');
    return Response.json({ success: true });
  });
  const send = vi.fn<EmailSender['send']>(async () => {
    steps.push('email');
  });
  const submit = (fields: Partial<typeof valid> = {}, changed: FormSettings = {}) => {
    const data = new FormData();
    for (const [name, value] of Object.entries({ ...valid, ...fields })) data.set(name, value);
    return submitContactForm(data, { settings: { ...settings, ...changed }, sender: { service: 'Test', send }, fetch: verify });
  };
  return { steps, verify, send, submit };
}

const logged: unknown[][] = [];
beforeEach(() => {
  logged.length = 0;
  for (const method of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    vi.spyOn(console, method).mockImplementation((...line) => void logged.push(line));
  }
});
afterEach(() => vi.restoreAllMocks());

describe('limits', () => {
  it.each<[string, Partial<typeof valid>, Record<string, string>]>([
    ['name of spaces only', { name: ' ' }, { name: form.nameEmpty }],
    ['name with a line break', { name: 'a\r\nb' }, { name: form.nameLineBreak }],
    ['name with a zero character', { name: 'a\0b' }, { name: form.nameLineBreak }],
    ['name of 61 characters', { name: 'x'.repeat(61) }, { name: form.nameTooLong }],
    ['email without a domain', { email: 'x' }, { email: form.emailWrong }],
    ['email with a one-letter ending', { email: 'a@b.c' }, { email: form.emailWrong }],
    ['email with a second line', { email: 'a@example.org\nBcc: b@example.org' }, { email: form.emailWrong }],
    ['email of 201 characters', { email: 'a'.repeat(189) + '@example.org' }, { email: form.emailWrong }],
    ['message of 701 characters', { message: 'x'.repeat(701) }, { message: form.messageTooLong }],
    ['two wrong fields', { name: '', email: '' }, { name: form.nameEmpty, email: form.emailWrong }],
  ])('refuse a %s', async (_, fields, errors) => {
    const { submit, verify, send } = setUp();
    expect(await submit(fields)).toEqual({ status: 'invalid', errors });
    expect(verify).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it('accept the longest values, with each line break of the message counted once', async () => {
    const { submit, send } = setUp();
    const longest = { name: 'x'.repeat(60), email: 'a'.repeat(188) + '@example.org', message: 'x\r\n'.repeat(350) };
    expect(await submit(longest)).toEqual({ status: 'sent' });
    expect(send.mock.calls[0]![0].message).toBe('x\n'.repeat(350));
    expect(await submit({ message: '' })).toEqual({ status: 'sent' });
  });
});

describe('order', () => {
  it('asks Turnstile, then sends one email with the subject and the visitor as reply-to', async () => {
    const { steps, submit, verify, send } = setUp();
    expect(await submit()).toEqual({ status: 'sent' });
    expect(steps).toEqual(['turnstile', 'email']);

    const [address, request] = verify.mock.calls[0]!;
    expect(address).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    // Exactly these two: the visitor's IP address is not sent.
    expect(Object.fromEntries(request!.body as URLSearchParams)).toEqual({ secret: '0x4AAAAAAAsecretkey', response: 'token-123' });
    expect(send.mock.calls).toEqual([
      [{ subject: 'Wiadomość ze strony', replyTo: { name: 'Anna', address: 'anna@example.org' }, message: 'Dzień dobry' } satisfies Email],
    ]);
  });

  it('stops at a filled trap field before the limits, without telling a lie', async () => {
    const { submit, verify, send } = setUp();
    expect(await submit({ website: 'spam', name: '' })).toEqual({ status: 'sending-failed' });
    expect(verify).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it.each<[string, FormSettings]>([
    ['the form is off', { CONTACT_FORM: 'off' }],
    ['the secret is missing', { TURNSTILE_SECRET_KEY: undefined }],
    ['the secret is a test key outside the test build', { TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA' }],
  ])('refuses at once when %s', async (_, changed) => {
    const { submit, verify, send } = setUp();
    expect(await submit({ name: '' }, changed)).toEqual({ status: 'sending-failed' });
    expect(verify).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it('refuses every call of the real action while the form is off', async () => {
    vi.stubGlobal('fetch', () => expect.unreachable('no request may leave'));
    expect(await sendContactForm(new FormData())).toEqual({ status: 'sending-failed' });
    vi.unstubAllGlobals();
  });
});

describe('Turnstile', () => {
  it.each<[string, () => Promise<Response>]>([
    ['a refusal', async () => Response.json({ success: false, 'error-codes': ['timeout-or-duplicate'] })],
    ['a success that is not true', async () => Response.json({ success: 'true' })],
    ['an empty answer', async () => Response.json(null)],
    ['a page instead of JSON', async () => new Response('<html>')],
    ['an error status', async () => Response.json({ success: true }, { status: 500 })],
    ['a network error', async () => Promise.reject(new TypeError('network'))],
  ])('fails on %s', async (_, answer) => {
    const { submit, verify, send } = setUp();
    verify.mockImplementation(answer);
    expect(await submit()).toEqual({ status: 'turnstile-failed' });
    expect(send).not.toHaveBeenCalled();
  });

  it('fails without a token, and after 5 seconds without an answer', async () => {
    const { submit, verify, send } = setUp();
    expect(await submit({ 'cf-turnstile-response': '' })).toEqual({ status: 'turnstile-failed' });
    expect(verify).not.toHaveBeenCalled();

    const limit = new AbortController();
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(limit.signal);
    verify.mockImplementation(
      (_, request) => new Promise((_resolve, reject) => request!.signal!.addEventListener('abort', () => reject(new Error('timeout')))),
    );
    const result = submit();
    limit.abort();
    expect(await result).toEqual({ status: 'turnstile-failed' });
    expect(timeout).toHaveBeenCalledWith(5000);
    expect(send).not.toHaveBeenCalled();
  });
});

describe('sending', () => {
  it('reports success only after the sender confirms', async () => {
    const { submit, send } = setUp();
    let confirm = () => {};
    send.mockReturnValue(new Promise<void>((resolve) => (confirm = resolve)));
    let result: unknown;
    const done = submit().then((value) => (result = value));
    await vi.waitFor(() => expect(send).toHaveBeenCalledOnce());
    expect(result).toBeUndefined();
    confirm();
    await done;
    expect(result).toEqual({ status: 'sent' });
  });

  it('fails when the sender fails, as the stand-in does for its agreed name', async () => {
    const { submit, send } = setUp();
    send.mockImplementation(standIn.send);
    expect(await submit({ name: failingName })).toEqual({ status: 'sending-failed' });
    expect(await submit()).toEqual({ status: 'sent' });
  });
});

describe('logs', () => {
  it('get one fixed code per failure and nothing of the visitor or the providers', async () => {
    const { submit, verify, send } = setUp();
    await submit();
    expect(logged).toEqual([]);

    await submit({}, { CONTACT_FORM: 'off' });
    await submit({ website: 'spam' });
    await submit({ email: 'secret-address' });
    verify.mockRejectedValueOnce(new Error('provider text with token-123'));
    await submit();
    send.mockRejectedValueOnce(new Error('provider text with anna@example.org'));
    await submit();
    expect(logged).toEqual([
      ['contact: refused'],
      ['contact: trap-filled'],
      ['contact: invalid-fields'],
      ['contact: turnstile-failed'],
      ['contact: sending-failed'],
    ]);
  });
});
