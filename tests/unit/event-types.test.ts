import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkEventTypes, readEventTypes } from '@/booking/event-types';

const user = 'test-gabinet';
const item = (fields: Record<string, unknown> = {}) => ({
  slug: 'konsultacja',
  title: 'Konsultacja',
  lengthInMinutes: 50,
  description: 'Opis',
  price: 15000,
  currency: 'pln',
  ...fields,
});
const success = (...data: unknown[]) => ({ status: 'success', data });

function stubFetch(answer: (init: RequestInit) => Promise<Response>) {
  return vi.fn((_url: string | URL | Request, init?: RequestInit) => answer(init ?? {}));
}

const refusal = (reason: string) => new RegExp(`Cal\\.com.*${user}.*${reason}`);

describe('Cal.com consultation types', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps the order and the public types, with only the kept fields', () => {
    const answer = success(
      item({ slug: 'druga', id: 1, locations: [], hidden: false }),
      item({ slug: 'ukryta', hidden: true, currency: 'usd' }),
      item({ slug: 'pierwsza', description: null }),
    );
    const kept = { title: 'Konsultacja', minutes: 50, price: 15000, currency: 'pln' };
    expect(checkEventTypes(answer, user)).toStrictEqual([
      { slug: 'druga', ...kept, description: 'Opis' },
      { slug: 'pierwsza', ...kept, description: '' },
    ]);
  });

  it('accepts PLN in either case and refuses another currency', () => {
    for (const currency of ['pln', 'PLN']) expect(checkEventTypes(success(item({ currency })), user)).toHaveLength(1);
    expect(() => checkEventTypes(success(item({ currency: 'eur' })), user)).toThrow(refusal('eur'));
  });

  it('takes a profile without public types as an empty list', () => {
    expect(checkEventTypes(success(), user)).toEqual([]);
  });

  it('refuses a malformed type or an unsuccessful answer, and accepts the committed fixture', () => {
    const bad: [unknown, string][] = [
      [success(item({ price: 12.5 })), 'price'],
      [success(item({ slug: undefined })), 'slug'],
      [success(item({ lengthInMinutes: 0 })), 'lengthInMinutes'],
      [{ status: 'error', data: [] }, 'status'],
    ];
    for (const [answer, reason] of bad) expect(() => checkEventTypes(answer, user)).toThrow(refusal(reason));

    const fixture: unknown = JSON.parse(readFileSync(new URL('../fixtures/booking-types.json', import.meta.url), 'utf8'));
    expect(checkEventTypes(fixture, user).map((type) => type.slug)).toEqual(['konsultacja-online', 'sesja-diagnostyczna']);
  });

  it('refuses what could show a hidden type or mangle the list', () => {
    const bad: [unknown, string][] = [
      [success(item({ hidden: 'true' })), 'hidden'],
      [success(item({ description: 12 })), 'description'],
      [success(item({ title: '' })), 'title'],
      [success(item({ price: -1 })), 'price'],
      [success(item({ currency: undefined })), 'currency'],
      [success(null), 'not an object'],
      [{ status: 'success', data: {} }, 'data'],
      [null, 'not an object'],
    ];
    for (const [answer, reason] of bad) expect(() => checkEventTypes(answer, user), reason).toThrow(refusal(reason));
  });

  it('names Cal.com and the user when there is no answer or the answer is not JSON', async () => {
    const offline = stubFetch(async () => Promise.reject(new TypeError('fetch failed')));
    await expect(readEventTypes(user, offline)).rejects.toThrow(refusal('fetch failed'));

    const page = stubFetch(async () => new Response('<!doctype html>', { status: 200 }));
    await expect(readEventTypes(user, page)).rejects.toThrow(refusal('JSON'));
  });

  it('names the status of a failed request and a timeout', async () => {
    const failed = stubFetch(async () => Response.json(success(), { status: 500 }));
    await expect(readEventTypes(user, failed)).rejects.toThrow(refusal('500'));

    vi.useFakeTimers();
    const silent = stubFetch(
      (init) => new Promise((_resolve, reject) => init.signal!.addEventListener('abort', () => reject(new Error('aborted')))),
    );
    const read = expect(readEventTypes(user, silent)).rejects.toThrow(refusal('timeout'));
    await vi.advanceTimersByTimeAsync(10_000);
    await read;
  });

  it('asks for the public types of the user, without a token', async () => {
    const stub = stubFetch(async () => Response.json(success(item())));
    await expect(readEventTypes(user, stub)).resolves.toHaveLength(1);
    const [address, init] = stub.mock.calls[0]!;
    expect(String(address)).toBe('https://api.cal.com/v2/event-types?username=test-gabinet');
    expect(init!.method ?? 'GET').toBe('GET');
    expect(init!.headers).toStrictEqual({ 'cal-api-version': '2026-06-12' });
  });
});
