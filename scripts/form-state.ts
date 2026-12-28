// The contact form's state for the Deploy summary, run after Build:
//
//   npm run --silent form-state
//
// Reads the Studio switch from src/content/content.generated.json and the domain and keys from the
// environment, decides through the same switch as next.config.ts, and appends one line to
// $GITHUB_STEP_SUMMARY (printed only, without it). When the switch is on but something is missing,
// it also prints a GitHub `::warning::`. Only whether the secret key exists is used; its value is
// never printed. A line written here and not in next.config.ts: Next may load its config more than
// once, which would repeat the line.
//
// Run by Node's type stripping: relative `.ts` imports, erasable syntax only.

import { appendFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { contactFormSwitch } from '../src/contact-form/switch.ts';
import { siteOrigin } from '../src/lib/origin.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const contentFile = path.join(root, 'src', 'content', 'content.generated.json');

type Env = Readonly<Record<string, string | undefined>>;

/** The summary line, and whether it warns: the switch is on, but the site shows the card. */
export function formStateLine(studioOn: boolean, env: Env): { line: string; warning: boolean } {
  const form = contactFormSwitch(studioOn, {
    SITE_URL: siteOrigin(env.SITE_URL),
    FORM_TEST_BUILD: env.FORM_TEST_BUILD,
    TURNSTILE_SITE_KEY: env.TURNSTILE_SITE_KEY,
    TURNSTILE_SECRET_KEY: env.TURNSTILE_SECRET_KEY,
  });
  if (form.on) return { line: 'Formularz kontaktowy: włączony.', warning: false };
  if (form.reason === 'studio-off') return { line: 'Formularz kontaktowy: wyłączony w Studio.', warning: false };
  return { line: `Formularz kontaktowy: włączony w Studio, ale strona pokazuje kartę kontaktu – brakuje: ${form.missing.join(', ')}.`, warning: true };
}

/** Writes the line and returns it. The tests call it with their own content file. */
export function main(options: { env: Env; contentFile?: string }): string {
  const content = JSON.parse(readFileSync(options.contentFile ?? contentFile, 'utf8')) as { kontakt: { formularzWlaczony?: boolean } };
  // A missing switch counts as off, as in next.config.ts.
  const { line, warning } = formStateLine(content.kontakt.formularzWlaczony === true, options.env);
  console.log(warning ? `::warning::${line}` : line);
  const summary = options.env.GITHUB_STEP_SUMMARY;
  if (summary) appendFileSync(summary, `${line}\n`);
  return line;
}

if (import.meta.main) {
  try {
    main({ env: process.env });
  } catch (error) {
    console.error(`form-state: ${(error as Error).message}`);
    process.exitCode = 1;
  }
}
