import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { formStateLine, main } from '../../scripts/form-state.ts';

const secret = '0x4AAAAAAAsecret-must-not-show';
const ready = { SITE_URL: 'https://example.pl', TURNSTILE_SITE_KEY: '0x4AAAAAAAsitekey', TURNSTILE_SECRET_KEY: secret };

describe('formStateLine', () => {
  it.each<[string, boolean, Record<string, string>, string]>([
    ['the Studio switch is off', false, ready, 'Formularz kontaktowy: wyłączony w Studio.'],
    ['everything is in place', true, ready, 'Formularz kontaktowy: włączony.'],
    [
      'the domain and the secret are missing',
      true,
      { ...ready, SITE_URL: '', TURNSTILE_SECRET_KEY: '' },
      'Formularz kontaktowy: włączony w Studio, ale strona pokazuje kartę kontaktu – brakuje: SITE_URL, TURNSTILE_SECRET_KEY.',
    ],
  ])('says so when %s', (_, studioOn, env, line) => {
    expect(formStateLine(studioOn, env).line).toBe(line);
  });

  it('warns only when the switch is on but something is missing', () => {
    expect(formStateLine(false, {}).warning).toBe(false);
    expect(formStateLine(true, ready).warning).toBe(false);
    expect(formStateLine(true, {}).warning).toBe(true);
  });
});

describe('the form-state step', () => {
  const temporary: string[] = [];
  afterEach(() => {
    vi.restoreAllMocks();
    for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  /** Runs the step on a content file whose form switch is `studioOn`, and returns what it printed and appended. */
  function runStep(studioOn: boolean, env: Record<string, string>) {
    const dir = mkdtempSync(path.join(tmpdir(), 'form-state-'));
    temporary.push(dir);
    const contentFile = path.join(dir, 'content.generated.json');
    writeFileSync(contentFile, JSON.stringify({ kontakt: { formularzWlaczony: studioOn } }));
    const summary = path.join(dir, 'summary.md');
    writeFileSync(summary, 'Treści: seed\n');
    const printed: string[] = [];
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      vi.spyOn(console, method).mockImplementation((...line) => void printed.push(line.join(' ')));
    }
    main({ env: { ...env, GITHUB_STEP_SUMMARY: summary }, contentFile });
    return { printed: printed.join('\n'), summary: readFileSync(summary, 'utf8') };
  }

  it('appends one line to the step summary, and warns in the missing case', () => {
    const missing = runStep(true, { ...ready, TURNSTILE_SITE_KEY: '' });
    const line = 'Formularz kontaktowy: włączony w Studio, ale strona pokazuje kartę kontaktu – brakuje: TURNSTILE_SITE_KEY.';
    expect(missing.summary).toBe(`Treści: seed\n${line}\n`);
    expect(missing.printed).toBe(`::warning::${line}`);

    const on = runStep(true, ready);
    expect(on.summary).toBe('Treści: seed\nFormularz kontaktowy: włączony.\n');
    expect(on.printed).not.toContain('::warning::');
  });

  it('counts a missing form switch as off', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'form-state-'));
    temporary.push(dir);
    const contentFile = path.join(dir, 'content.generated.json');
    writeFileSync(contentFile, JSON.stringify({ kontakt: {} }));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(main({ env: ready, contentFile })).toBe('Formularz kontaktowy: wyłączony w Studio.');
  });

  it('never prints or writes the secret key, only whether it exists', () => {
    for (const studioOn of [false, true]) {
      for (const env of [ready, { ...ready, SITE_URL: '' }]) {
        const { printed, summary } = runStep(studioOn, env);
        expect(printed + summary).not.toContain(secret);
      }
    }
  });
});
