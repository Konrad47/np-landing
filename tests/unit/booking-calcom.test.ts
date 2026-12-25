import { afterEach, describe, expect, it, vi } from 'vitest';
import { calcomSource } from '@/booking/calcom';

const source = calcomSource({ user: 'jan-testowy', event: 'konsultacja' });
const never = () => new AbortController().signal;

function stubFetch(answer: (init: RequestInit) => Promise<Response>) {
  const stub = vi.fn((_url: string | URL | Request, init?: RequestInit) => answer(init ?? {}));
  vi.stubGlobal('fetch', stub);
  return stub;
}

const success = (data: unknown) => async () => Response.json({ status: 'success', data });

describe('Cal.com slot source', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('asks for the free hours of one month, with no credentials and no cache', async () => {
    const stub = stubFetch(success({}));
    await expect(source.month('2028-02', never())).resolves.toEqual({});
    const [address, init] = stub.mock.calls[0]!;
    const url = new URL(String(address));
    expect(url.origin + url.pathname).toBe('https://api.cal.com/v2/slots');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      username: 'jan-testowy',
      eventTypeSlug: 'konsultacja',
      start: '2028-02-01',
      end: '2028-02-29',
      timeZone: 'Europe/Warsaw',
    });
    expect(init).toMatchObject({ headers: { 'cal-api-version': '2024-09-04' }, credentials: 'omit', cache: 'no-store' });
  });

  it('groups the starts by their Warsaw date, sorted, once each and inside the month', async () => {
    stubFetch(
      success({
        // The keys are not trusted: each start is placed by its own date in Warsaw.
        '2027-01-01': [
          { start: '2027-01-07T11:00:00.000+01:00' },
          { start: '2027-01-07T09:00:00.000+01:00' },
          { start: '2027-01-07T08:00:00Z' },
          { start: '2026-12-31T23:30:00Z' },
          { start: '2026-12-31T22:30:00Z' },
          { start: '2027-01-31T23:30:00Z' },
        ],
      }),
    );
    await expect(source.month('2027-01', never())).resolves.toEqual({
      '2027-01-01': ['2026-12-31T23:30:00.000Z'],
      '2027-01-07': ['2027-01-07T08:00:00.000Z', '2027-01-07T10:00:00.000Z'],
    });
  });

  it('rejects a failed, badly shaped, unreachable, aborted or silent answer', async () => {
    const bad: [string, () => Promise<Response>][] = [
      ['status 500', async () => Response.json({ status: 'success', data: {} }, { status: 500 })],
      ['not JSON', async () => new Response('<html>')],
      ['status error', async () => Response.json({ status: 'error', data: {} })],
      ['no data', async () => Response.json({ status: 'success' })],
      ['data is a list', success([])],
      ['day is not a list', success({ '2027-01-07': {} })],
      ['no start', success({ '2027-01-07': [{}] })],
      ['unparsable start', success({ '2027-01-07': [{ start: 'jutro' }] })],
      ['network error', () => Promise.reject(new TypeError('fetch failed'))],
    ];
    for (const [name, answer] of bad) {
      stubFetch(answer);
      await expect(source.month('2027-01', never()), name).rejects.toThrow();
    }

    // A request that only ever ends when its signal aborts it.
    stubFetch(
      ({ signal }) => new Promise((_, reject) => {
        if (signal!.aborted) reject(signal!.reason);
        signal!.addEventListener('abort', () => reject(signal!.reason));
      }),
    );
    const caller = new AbortController();
    const aborted = expect(source.month('2027-01', caller.signal)).rejects.toThrow();
    caller.abort();
    await aborted;
    await expect(source.month('2027-01', caller.signal)).rejects.toThrow();

    vi.useFakeTimers();
    const silent = expect(source.month('2027-01', never())).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(10_000);
    await silent;
    expect(vi.getTimerCount()).toBe(0);
  });
});
