import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';

type HeaderRule = { source: string; headers: { key: string; value: string }[] };

async function pageHeaders(siteUrl: string): Promise<Record<string, string>> {
  vi.stubEnv('SITE_URL', siteUrl);
  vi.resetModules();
  const { default: config } = await import('../../next.config.ts');
  const rules = (await config.headers!()) as HeaderRule[];
  expect(rules).toHaveLength(1);
  expect(rules[0]!.source).toBe('/:path*');
  return Object.fromEntries(rules[0]!.headers.map((h) => [h.key, h.value]));
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('page headers', () => {
  it('match the spec table, with the practical CSP', async () => {
    const headers = await pageHeaders('');
    expect(headers).toEqual({
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      'Strict-Transport-Security': 'max-age=31536000',
      'Content-Security-Policy':
        "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
      'X-Robots-Tag': 'noindex, nofollow',
    });
  });

  it('send X-Robots-Tag only without a domain', async () => {
    expect((await pageHeaders(''))['X-Robots-Tag']).toBe('noindex, nofollow');
    expect(await pageHeaders('https://example.pl')).not.toHaveProperty('X-Robots-Tag');
  });

  it('allow one more source in script-src and frame-src', async () => {
    vi.resetModules();
    const { contentSecurityPolicy } = await import('../../next.config.ts');
    const csp = contentSecurityPolicy({ script: ['https://challenges.cloudflare.com'], frame: ['https://challenges.cloudflare.com'] });
    expect(csp).toContain("script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com;");
    expect(csp).toContain("frame-src 'self' https://challenges.cloudflare.com;");
  });

  it('allow one more source in connect-src, after self', async () => {
    vi.resetModules();
    const { contentSecurityPolicy } = await import('../../next.config.ts');
    const csp = contentSecurityPolicy({ connect: ['https://api.cal.com'] });
    expect(csp).toContain("connect-src 'self' https://api.cal.com;");
    expect(csp).toContain("script-src 'self' 'unsafe-inline';");
    expect(csp).not.toContain('frame-src');
  });
});

describe('wrangler.jsonc', () => {
  it('keeps only fixed log codes: logs on, invocation logs off', () => {
    const text = readFileSync(new URL('../../wrangler.jsonc', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    const wrangler = JSON.parse(text) as { observability: { logs: { enabled: boolean; invocation_logs: boolean } } };
    expect(wrangler.observability.logs.enabled).toBe(true);
    expect(wrangler.observability.logs.invocation_logs).toBe(false);
  });
});
