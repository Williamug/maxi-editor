// Browser tests for the Laravel package: Livewire 3 or 4 (whichever Composer
// installed), plain Blade forms and Alpine, against the workbench app that
// `vendor/bin/testbench serve` runs from this repository.
// Needs `composer install` and the built dist/. Run with `npm run test:livewire`.
import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.MAXI_E2E_PORT || 8125);

export default defineConfig({
  testDir: './laravel/e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: { width: 1280, height: 900 },
    trace: 'retain-on-failure'
  },
  webServer: {
    command: `php vendor/bin/testbench serve --port=${PORT} --no-reload`,
    url: `http://127.0.0.1:${PORT}/post`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } }
  ]
});
