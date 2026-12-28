import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { failingName } from '../fakes/email-sender';

const read = (name: string) => readFileSync(new URL(`../../.github/workflows/${name}`, import.meta.url), 'utf8');
const ci = read('ci.yml');
const deploy = read('deploy.yml');

/** The text of each job, by its name: jobs are the keys indented by two spaces under `jobs:`. */
const jobs = Object.fromEntries(
  deploy
    .split(/^jobs:\r?\n/m)[1]!
    .split(/^(?= {2}[\w-]+:)/m)
    .filter((text) => /^ {2}[\w-]+:/.test(text))
    .map((text) => [text.trim().split(':')[0]!, text]),
);

describe('workflows', () => {
  it('give the settings only to the last job of the deployment', () => {
    const settings = /SITE_URL|CONTACT_FORM|TURNSTILE_|FORM_TEST_BUILD|BOOKING_TEST_BUILD|SANITY_/;
    expect(ci).not.toMatch(settings);
    expect(Object.keys(jobs)).toEqual(['guard', 'checks', 'deploy']);
    expect(deploy.split(/^ {2}deploy:/m)[0]).not.toMatch(settings);
    for (const name of ['SITE_URL', 'CONTACT_FORM', 'TURNSTILE_SITE_KEY']) expect(jobs.deploy).toContain(`vars.${name}`);
    expect(jobs.deploy).toContain('secrets.TURNSTILE_SECRET_KEY');
    expect(deploy).not.toContain('FORM_TEST_BUILD');
    expect(deploy).not.toContain('BOOKING_TEST_BUILD');
    for (const name of ['SANITY_PROJECT_ID', 'SANITY_DATASET']) expect(jobs.deploy).toContain(`vars.${name}`);
    expect(deploy).not.toContain('secrets.SANITY');
  });

  it('start by hand or by a Sanity publish, which needs the Sanity variables', () => {
    const on = [
      'on:',
      '  workflow_dispatch:',
      '    inputs:',
      '      source:',
      '        description: Who started the run',
      '        type: choice',
      '        options:',
      '          - hand',
      '          - sanity',
      '        default: hand',
      '',
      'permissions:',
    ].join('\n');
    expect(deploy.replaceAll('\r\n', '\n')).toContain(`\n${on}`);
    expect(ci + deploy).not.toContain('repository_dispatch');
    const firstStep = jobs.deploy!.split(/^(?= {6}- )/m)[1];
    expect(firstStep).toMatch(/^ {8}if: inputs\.source == 'sanity'\r?$/m);
  });

  it('run the browser tests in the Playwright image of the installed version', () => {
    const lock = JSON.parse(readFileSync(new URL('../../package-lock.json', import.meta.url), 'utf8'));
    const version: string = lock.packages['node_modules/@playwright/test'].version;
    const images = [...ci.matchAll(/image: mcr\.microsoft\.com\/playwright:v([\d.]+)-/g)].map((match) => match[1]);
    // The site, the form test build and the booking test build.
    expect(images).toEqual([version, version, version]);
    expect(ci).not.toContain('playwright install');
  });

  it('deploy only after the guard, the checks and the search for the stand-in sender', () => {
    expect(jobs.checks).toMatch(/needs: guard\r?\n {4}uses: \.\/\.github\/workflows\/ci\.yml\s*$/);
    expect(jobs.deploy).toContain('needs: checks');
    expect(deploy).not.toMatch(/always\(\)|continue-on-error|!cancelled\(\)|failure\(\)/);

    expect(jobs.deploy).toContain(`MARKER: ${failingName}\n`);
    const order = ['npm run build:worker', 'grep -rqF -- "$MARKER" .open-next', 'opennextjs-cloudflare deploy', 'npm run verify'];
    const places = order.map((command) => jobs.deploy!.indexOf(command));
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((a, b) => a - b));
  });
});
