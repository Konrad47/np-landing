import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendContactForm } from '@/contact-form/action';
import type { Email, EmailSender } from '@/contact-form/email-sender';
import type { FormRateLimit } from '@/contact-form/rate-limit';
import { submitContactForm } from '@/contact-form/submit';
import type { FormSettings } from '@/contact-form/switch';
import { emailSender as standIn, failingName } from '../fakes/email-sender';
import texts from '../fixtures/new-texts.json';

// The real action reads the visitor's address from the request; outside a request there is none.
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));

const practice = 'gabinet@example.pl';
const visitorKey = '203.0.113.7';
const settings: FormSettings = {
  SITE_URL: 'https://www.example.pl',
  FORM_ON: 'on',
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
  const allows = vi.fn<FormRateLimit['allows']>(async () => {
    steps.push('limit');
    return true;
  });
  const send = vi.fn<EmailSender['send']>(async () => {
    steps.push('email');
  });
  const submit = (fields: Partial<typeof valid> = {}, changed: FormSettings = {}) => {
    const data = new FormData();
    for (const [name, value] of Object.entries({ ...valid, ...fields })) data.set(name, value);
    return submitContactForm(data, {
      settings: { ...settings, ...changed },
      sender: { service: 'Test', send },
      fetch: verify,
      recipient: practice,
      rateLimit: { allows },
      visitorKey,
    });
  };
  return { steps, verify, allows, send, submit };
}

/** The email's text as the practice reads it. */
const textOf = (name: string, email: string, message: string) => `Imię: ${name}\nE-mail: ${email}\n\n${message}`;

const logged: unknown[][] = [];
beforeEach(() => {
  logged.length = 0;
  for (const method of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    vi.spyOn(console, method).mockImplementation((...line) => void logged.push(line));
  }
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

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
    expect(send.mock.calls[0]![0].message).toBe(textOf(longest.name, longest.email, 'x\n'.repeat(350)));
    expect(await submit({ message: '' })).toEqual({ status: 'sent' });
    expect(send.mock.calls[1]![0].message).toBe(textOf('Anna', 'anna@example.org', '(bez wiadomości)'));
  });
});

describe('order', () => {
  it('asks Turnstile, then the limit, then sends one email from the site to the practice, the visitor as reply-to', async () => {
    const { steps, submit, verify, allows, send } = setUp();
    expect(await submit()).toEqual({ status: 'sent' });
    expect(steps).toEqual(['turnstile', 'limit', 'email']);
    expect(allows.mock.calls).toEqual([[visitorKey, 'Anna']]);

    const [address, request] = verify.mock.calls[0]!;
    expect(address).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    // Exactly these two: the visitor's IP address is not sent.
    expect(Object.fromEntries(request!.body as URLSearchParams)).toEqual({ secret: '0x4AAAAAAAsecretkey', response: 'token-123' });
    expect(send.mock.calls).toEqual([
      [
        {
          // The domain without "www.", never the visitor's address.
          from: 'formularz@example.pl',
          to: practice,
          subject: 'Wiadomość ze strony',
          replyTo: { name: 'Anna', address: 'anna@example.org' },
          message: textOf('Anna', 'anna@example.org', 'Dzień dobry'),
        } satisfies Email,
      ],
    ]);
  });

  it('sends from formularz@test.invalid in the test build, which has no domain', async () => {
    const { submit, send } = setUp();
    const testBuild = {
      SITE_URL: undefined,
      FORM_TEST_BUILD: '1',
      TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
      TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA',
    };
    expect(await submit({}, testBuild)).toEqual({ status: 'sent' });
    expect(send.mock.calls[0]![0].from).toBe('formularz@test.invalid');
  });

  it.each([
    ['a domain without "www."', 'https://example.pl', 'formularz@example.pl'],
    ['another subdomain, kept as it is', 'https://gabinet.example.pl', 'formularz@gabinet.example.pl'],
  ])('sends from %s', async (_, SITE_URL, from) => {
    const { submit, send } = setUp();
    expect(await submit({}, { SITE_URL })).toEqual({ status: 'sent' });
    expect(send.mock.calls[0]![0].from).toBe(from);
  });

  it('refuses at once without a domain outside the test build: there is no address to send from', async () => {
    const { submit, verify, send } = setUp();
    expect(await submit({}, { SITE_URL: undefined })).toEqual({ status: 'sending-failed' });
    expect(verify).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it('stops at a refused limit after Turnstile, and sends nothing', async () => {
    const { steps, submit, allows, send } = setUp();
    allows.mockResolvedValueOnce(false);
    expect(await submit()).toEqual({ status: 'rate-limited' });
    expect(steps).toEqual(['turnstile']);
    expect(send).not.toHaveBeenCalled();
  });

  it('stops at a filled trap field before the limits, without telling a lie', async () => {
    const { submit, verify, send } = setUp();
    expect(await submit({ website: 'spam', name: '' })).toEqual({ status: 'sending-failed' });
    expect(verify).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it.each<[string, FormSettings]>([
    ['the form is off', { FORM_ON: '' }],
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
  });

  it('gets the practice address, the limiter and the visitor address from the real action', async () => {
    vi.resetModules();
    const send = vi.fn<EmailSender['send']>(async () => {});
    const allows = vi.fn<FormRateLimit['allows']>(async () => true);
    vi.doMock('@/contact-form/email-sender', () => ({ emailSender: { service: 'Test', send } }));
    vi.doMock('@/contact-form/rate-limit', () => ({ formRateLimit: { allows } }));
    vi.doMock('next/headers', () => ({ headers: async () => new Headers({ 'cf-connecting-ip': visitorKey }) }));
    for (const [name, value] of Object.entries(settings)) vi.stubEnv(name, value);
    vi.stubGlobal('fetch', async () => Response.json({ success: true }));
    try {
      const { sendContactForm: action } = await import('@/contact-form/action');
      const { contact } = await import('@/content/contact');
      const data = new FormData();
      for (const [name, value] of Object.entries(valid)) data.set(name, value);
      expect(await action(data)).toEqual({ status: 'sent' });
      expect(send.mock.calls[0]![0].to).toBe(contact.email.text);
      expect(allows.mock.calls).toEqual([[visitorKey, 'Anna']]);
    } finally {
      vi.doUnmock('@/contact-form/email-sender');
      vi.doUnmock('@/contact-form/rate-limit');
      vi.doUnmock('next/headers');
    }
  });

  it('keys the limit on "unknown" in the real action when the request carries no visitor address', async () => {
    vi.resetModules();
    const allows = vi.fn<FormRateLimit['allows']>(async () => false);
    vi.doMock('@/contact-form/rate-limit', () => ({ formRateLimit: { allows } }));
    vi.doMock('next/headers', () => ({ headers: async () => new Headers() }));
    for (const [name, value] of Object.entries(settings)) vi.stubEnv(name, value);
    vi.stubGlobal('fetch', async () => Response.json({ success: true }));
    try {
      const { sendContactForm: action } = await import('@/contact-form/action');
      const data = new FormData();
      for (const [name, value] of Object.entries(valid)) data.set(name, value);
      expect(await action(data)).toEqual({ status: 'rate-limited' });
      expect(allows.mock.calls).toEqual([['unknown', 'Anna']]);
    } finally {
      vi.doUnmock('@/contact-form/rate-limit');
      vi.doUnmock('next/headers');
    }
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

  it('has a stand-in that refuses a recipient that is not an address and a sender that is not the site', async () => {
    const email: Email = { from: 'formularz@test.invalid', to: practice, subject: 'Temat', replyTo: { name: 'Anna', address: 'anna@example.org' }, message: '' };
    await expect(standIn.send(email)).resolves.toBeUndefined();
    await expect(standIn.send({ ...email, to: 'gabinet' })).rejects.toThrow();
    await expect(standIn.send({ ...email, from: 'anna@example.org' })).rejects.toThrow();
  });

  it('gives up at 10 seconds without a confirmation, and not before', async () => {
    vi.useFakeTimers();
    const { submit, send } = setUp();
    send.mockReturnValue(new Promise<void>(() => {}));
    let result: unknown;
    const done = submit().then((value) => (result = value));
    await vi.advanceTimersByTimeAsync(9_999);
    expect(send).toHaveBeenCalledOnce();
    expect(result).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    await done;
    expect(result).toEqual({ status: 'sending-failed' });
    expect(logged).toEqual([['contact: send-timeout']]);
  });

  it('clears the timer once the send settles', async () => {
    vi.useFakeTimers();
    const { submit, send } = setUp();
    expect(await submit()).toEqual({ status: 'sent' });
    send.mockRejectedValueOnce(new Error('refused'));
    expect(await submit()).toEqual({ status: 'sending-failed' });
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('logs', () => {
  it('get one fixed code per failure and nothing of the visitor or the providers', async () => {
    const { submit, verify, allows, send } = setUp();
    await submit();
    expect(logged).toEqual([]);

    await submit({}, { FORM_ON: '' });
    await submit({ website: 'spam' });
    await submit({ email: 'secret-address' });
    verify.mockRejectedValueOnce(new Error('provider text with token-123'));
    await submit();
    send.mockRejectedValueOnce(new Error('provider text with anna@example.org'));
    await submit();
    send.mockRejectedValueOnce(Object.assign(new Error('provider text'), { code: 'E_RECIPIENT_NOT_ALLOWED' }));
    await submit();
    send.mockRejectedValueOnce(Object.assign(new Error('provider text'), { code: 'not anna@example.org' }));
    await submit();
    allows.mockResolvedValueOnce(false);
    await submit();
    expect(logged).toEqual([
      ['contact: refused'],
      ['contact: trap-filled'],
      ['contact: invalid-fields'],
      ['contact: turnstile-failed'],
      ['contact: sending-failed'],
      ['contact: sending-failed E_RECIPIENT_NOT_ALLOWED'],
      ['contact: sending-failed'],
      ['contact: rate-limited'],
    ]);
  });
});
