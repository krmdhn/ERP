import { defineConfig, devices } from '@playwright/test'

/**
 * Playwright E2E configuration for Integrated Warehouse ERP.
 *
 * Architecture:
 *   - Backend : Laravel 10 on port 8001 (served with .env.e2e / e2e.sqlite)
 *   - Frontend: Vite dev server on port 5173
 *
 * Before running tests:
 *   1. Set up E2E database:
 *        cd backend && php artisan e2e:setup (with DB_DATABASE=database/e2e.sqlite)
 *   2. Start backend:
 *        cd backend && php artisan serve --port=8001 (env pointing to e2e.sqlite)
 *   3. Start frontend:
 *        cd frontend && npm run dev
 *   4. Run tests:
 *        cd e2e && npm test
 */
export default defineConfig({
  testDir:   './specs',
  outputDir: './test-results',

  /* Run tests in parallel within a file, but not across files to keep
     E2E database state predictable. */
  fullyParallel: false,
  workers:       1,

  /* Retry flaky tests once in CI */
  retries: process.env.CI ? 2 : 0,

  /* Reporter */
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'test-results/results.json' }],
  ],

  use: {
    /* Frontend base URL */
    baseURL: 'http://localhost:5173',

    /* Keep full trace on failure for debugging */
    trace:      'on-first-retry',
    screenshot: 'only-on-failure',
    video:      'off',

    /* Sanctum SPA uses cookies — Playwright handles them automatically */
    // No storageState needed; auth is handled via real login flow per test
  },

  /* Only Chromium for now — add more browsers when needed */
  projects: [
    {
      name:    'chromium',
      use: { ...devices['Desktop Chrome'], channel: 'chromium' },
    },
  ],
})
