import { defineConfig, devices } from '@playwright/test';

const port = 8789;
// With BASE_URL set the tests use that server, which must serve the test build.
const baseURL = process.env.BASE_URL ?? `http://localhost:${port}`;

// Turnstile's official test keys: every check passes, and no account is involved.
// https://developers.cloudflare.com/turnstile/troubleshooting/testing/
const siteKey = '1x00000000000000000000AA';
const secretKey = '1x0000000000000000000000000000000AA';

export default defineConfig({
  testDir: '.',
  // The first test looks for the marker, so the tests run in the order of the file.
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 20_000 },
  reporter: 'list',
  use: { baseURL },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['iPhone 13'] } },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        // The build needs the secret key to be present; the Worker gets it as a local variable.
        command: `npm run build:worker && npx opennextjs-cloudflare preview -- --port ${port} --var TURNSTILE_SECRET_KEY:${secretKey}`,
        cwd: '../..',
        env: {
          // Also lays tests/fixtures/form-on.ndjson over the seed, which switches the form on in the content.
          FORM_TEST_BUILD: '1',
          TURNSTILE_SITE_KEY: siteKey,
          TURNSTILE_SECRET_KEY: secretKey,
          SITE_URL: '',
        },
        url: baseURL,
        timeout: 300_000,
        reuseExistingServer: false,
      },
});
