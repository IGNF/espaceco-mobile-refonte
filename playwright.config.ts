import { defineConfig, devices } from '@playwright/test'

// Port 4174 so the tests never reuse a preview started by hand on 4173 with the real configuration.
const baseURL = 'http://127.0.0.1:4174'

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }], ['./tests/reporters/playwrightSummaryReporter.ts']]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    // A failed test leaves, in the HTML report, a screenshot of the page and a trace of its first run:
    // every action, the page before and after it, the console and the network.
    screenshot: 'only-on-failure',
    trace: 'retain-on-first-failure',
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    // The phone is at IGN, in Saint-Mandé.
    permissions: ['geolocation'],
    geolocation: { latitude: 48.8459, longitude: 2.4248 },
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Phone sized screen, like the app on a smartphone.
        viewport: { width: 390, height: 844 },
      },
    },
  ],
  webServer: {
    command: 'npm run build:e2e && npm run preview:e2e',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
