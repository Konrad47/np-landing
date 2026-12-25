import { defineConfig, devices } from '@playwright/test';

const port = 8790;
// With BASE_URL set the tests use that server, which must serve the booking test build.
const baseURL = process.env.BASE_URL ?? `http://localhost:${port}`;

export default defineConfig({
  testDir: '.',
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
        // The content step merges tests/fixtures/booking-on.ndjson into the seed: the calendar, the terms
        // and invented business details are on. It refuses to run with the Sanity variables set.
        command: `npm run build:worker && npx opennextjs-cloudflare preview -- --port ${port}`,
        cwd: '../..',
        env: {
          BOOKING_TEST_BUILD: '1',
          SITE_URL: '',
        },
        url: baseURL,
        timeout: 300_000,
        reuseExistingServer: false,
      },
});
