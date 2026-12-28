import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formRateLimit } from '@/contact-form/rate-limit';
import { formRateLimit as standIn, limitReachedName } from '../fakes/rate-limit';

const context = vi.hoisted(() => ({ env: {} as Record<string, unknown> }));
vi.mock('@opennextjs/cloudflare', () => ({ getCloudflareContext: () => context }));

const logged: unknown[][] = [];
beforeEach(() => {
  logged.length = 0;
  for (const method of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    vi.spyOn(console, method).mockImplementation((...line) => void logged.push(line));
  }
});
afterEach(() => {
  context.env = {};
  vi.restoreAllMocks();
});

describe('the form rate limit', () => {
  it.each([
    ['allows', true],
    ['refuses', false],
  ])('%s as the FORM_RATE_LIMIT binding answers for the visitor address', async (_, success) => {
    const limit = vi.fn(async () => ({ success }));
    context.env = { FORM_RATE_LIMIT: { limit } };
    expect(await formRateLimit.allows('203.0.113.7', 'Anna')).toBe(success);
    // The key is the address only: the visitor's name never reaches the limiter.
    expect(limit.mock.calls).toEqual([[{ key: '203.0.113.7' }]]);
    expect(logged).toEqual([]);
  });

  it('lets the message through, with a fixed code, when the binding is missing', async () => {
    expect(await formRateLimit.allows('203.0.113.7', 'Anna')).toBe(true);
    expect(logged).toEqual([['contact: rate-limit-unavailable']]);
  });

  it('lets the message through, with a fixed code and nothing of the error, when the binding throws', async () => {
    context.env = { FORM_RATE_LIMIT: { limit: vi.fn(async () => Promise.reject(new Error('limiter down for 203.0.113.7'))) } };
    expect(await formRateLimit.allows('203.0.113.7', 'Anna')).toBe(true);
    expect(logged).toEqual([['contact: rate-limit-failed']]);
  });
});

describe('the stand-in limit of the test build', () => {
  it('refuses only its agreed name', async () => {
    expect(limitReachedName).toBe('stand-in-limit-reached');
    expect(await standIn.allows('unknown', limitReachedName)).toBe(false);
    expect(await standIn.allows('unknown', 'Anna')).toBe(true);
  });
});
