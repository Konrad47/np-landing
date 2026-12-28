// The public consultation types of a Cal.com profile, read by the build's content step: no token.
// Anything but the expected answer throws, so a publish never shows wrong data. Run by Node's type
// stripping: relative `.ts` imports, `import type` for types, erasable syntax only.
import type { ConsultationType } from './consultation-types.ts';

const timeoutMs = 10_000;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function failure(user: string, reason: string): Error {
  return new Error(`Could not read the consultation types from Cal.com for user ${user}: ${reason}`);
}

function toType(item: Record<string, unknown>, user: string): ConsultationType {
  const refuse = (field: string): never => {
    throw failure(user, `unexpected answer, ${field} is ${JSON.stringify(item[field]) ?? 'missing'}`);
  };
  const { slug, title, lengthInMinutes, description, price, currency } = item;
  if (typeof slug !== 'string' || slug === '') return refuse('slug');
  if (typeof title !== 'string' || title === '') return refuse('title');
  if (typeof lengthInMinutes !== 'number' || !Number.isInteger(lengthInMinutes) || lengthInMinutes <= 0) return refuse('lengthInMinutes');
  if (description !== undefined && description !== null && typeof description !== 'string') return refuse('description');
  if (typeof price !== 'number' || !Number.isInteger(price) || price < 0) return refuse('price');
  if (typeof currency !== 'string') return refuse('currency');
  if (currency.toLowerCase() !== 'pln') throw failure(user, `the currency of "${slug}" is ${currency}, not PLN`);
  return { slug, title, minutes: lengthInMinutes, description: description ?? '', price, currency };
}

/** The public types in an event-types answer of Cal.com, in its order. */
export function checkEventTypes(answer: unknown, user: string): ConsultationType[] {
  if (!isObject(answer)) throw failure(user, 'unexpected answer, not an object');
  if (answer.status !== 'success') throw failure(user, `unexpected answer, status is ${JSON.stringify(answer.status) ?? 'missing'}`);
  if (!Array.isArray(answer.data)) throw failure(user, 'unexpected answer, data is not a list');
  return answer.data.flatMap((item: unknown) => {
    if (!isObject(item)) throw failure(user, 'unexpected answer, a type is not an object');
    // Anything but a boolean could be a hidden type, so it is refused rather than shown.
    if (item.hidden !== undefined && typeof item.hidden !== 'boolean') throw failure(user, 'unexpected answer, hidden is not true or false');
    return item.hidden ? [] : [toType(item, user)];
  });
}

export async function readEventTypes(user: string, fetchFn: typeof fetch = fetch): Promise<ConsultationType[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let answer: unknown;
  try {
    const response = await fetchFn(`https://api.cal.com/v2/event-types?${new URLSearchParams({ username: user })}`, {
      headers: { 'cal-api-version': '2026-06-12' },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    answer = await response.json();
  } catch (error) {
    throw failure(user, controller.signal.aborted ? `timeout after ${timeoutMs / 1000} s` : (error as Error).message);
  } finally {
    clearTimeout(timer);
  }
  return checkEventTypes(answer, user);
}
