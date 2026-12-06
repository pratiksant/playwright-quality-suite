import { defineConfig, devices } from '@playwright/test';
import { env } from './src/config/env';

/** User journeys run in every browser engine: rendering and event handling differ between them. */
const UI_SPECS = ['ui/**/*.spec.ts'];

/** Accessibility scans run in Chromium only: axe inspects the DOM, which is engine-independent. */
const A11Y_SPECS = ['a11y/**/*.spec.ts'];

/**
 * Browser tests talk to a remote, shared server and include browser start-up time, so they get a
 * larger budget than API tests. Measured: a cold browser plus a slow first page load can take
 * ~25s on a busy machine before the test body starts.
 */
const BROWSER_TEST_TIMEOUT = 45_000;

/**
 * Web-first assertions return as soon as they pass, so a higher ceiling costs passing tests
 * nothing. Measured: Firefox under parallel load can need >5s to render an admin page.
 */
const BROWSER_EXPECT_TIMEOUT = 10_000;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,

  // A stray `test.only` must never silently shrink the CI suite.
  forbidOnly: env.isCI,

  // Retries only in CI: locally a flaky test should fail loudly so it gets fixed.
  // In CI a retry plus the trace from the failed attempt gives evidence without blocking the pipeline.
  retries: env.isCI ? 2 : 0,

  // The default target is a shared public demo; keep CI parallelism modest to be a good citizen.
  ...(env.isCI && { workers: 2 }),

  reporter: env.isCI
    ? [['list'], ['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'on-failure' }]],

  timeout: 30_000,
  expect: { timeout: 5_000 },

  use: {
    baseURL: env.baseURL,
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
    // Failure evidence: kept only when a test fails, so passing runs stay fast and small.
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'api',
      testMatch: ['api/**/*.spec.ts'],
      // No browser is launched: API specs only use the `request` fixture.
    },
    {
      name: 'chromium',
      testMatch: [...UI_SPECS, ...A11Y_SPECS],
      timeout: BROWSER_TEST_TIMEOUT,
      expect: { timeout: BROWSER_EXPECT_TIMEOUT },
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      testMatch: UI_SPECS,
      timeout: BROWSER_TEST_TIMEOUT,
      expect: { timeout: BROWSER_EXPECT_TIMEOUT },
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      testMatch: UI_SPECS,
      timeout: BROWSER_TEST_TIMEOUT,
      expect: { timeout: BROWSER_EXPECT_TIMEOUT },
      use: { ...devices['Desktop Safari'] },
    },
  ],
});
