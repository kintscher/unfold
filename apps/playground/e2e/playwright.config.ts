import { defineConfig, devices } from '@playwright/test';

const PORT = 3311;
/** Point at a running server instead (e.g. `E2E_BASE_URL=http://localhost:3210` for `pnpm dev`). */
const EXTERNAL = process.env.E2E_BASE_URL;

/**
 * Smoke test of a production build: clicks every Demo suggestion and fails on
 * any page error. Locally it uses installed Google Chrome; in CI, Playwright's Chromium.
 * Run `pnpm --filter playground build` first.
 */
export default defineConfig({
  testDir: '.',
  outputDir: '../../../test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? [['github'], ['html', { outputFolder: '../../../playwright-report', open: 'never' }]] : 'list',
  timeout: 45_000,
  use: {
    baseURL: EXTERNAL ?? `http://localhost:${PORT}`,
    channel: process.env.CI ? undefined : 'chrome',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: process.env.CI ? undefined : 'chrome' } },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel: process.env.CI ? undefined : 'chrome' } },
  ],
  webServer: EXTERNAL
    ? undefined
    : {
        // Demo-only, so the smoke test never calls a real provider even if .env has keys.
        command: `pnpm exec next start --port ${PORT}`,
        cwd: '..',
        env: { UNFOLD_DEMO_ONLY: '1' },
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
});
