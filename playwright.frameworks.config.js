// The React, Vue and Svelte components in a real Vite app (e2e/frameworks),
// built for production and served. `npm run test:frameworks`.
import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.MAXI_FRAMEWORKS_PORT || 8140);

export default defineConfig({
  testDir: './e2e/frameworks',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: 'retain-on-failure' },
  webServer: {
    command: `node e2e/frameworks/link.js && vite build --config e2e/frameworks/vite.config.js && vite preview --config e2e/frameworks/vite.config.js --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}/react.html`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } }
  ]
});
