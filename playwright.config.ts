import { defineConfig, devices } from '@playwright/test';

const port = 8788;
// With BASE_URL set the tests use that server; otherwise Playwright starts the preview.
const baseURL = process.env.BASE_URL ?? `http://localhost:${port}`;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // The preview server times out under the default worker count; fewer workers and a CI retry keep runs stable.
  workers: process.env.CI ? 1 : 2,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: { baseURL },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['iPhone 13'] } },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : { command: 'npm run preview', url: baseURL, timeout: 120_000, reuseExistingServer: false },
});
