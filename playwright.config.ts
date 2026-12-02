import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173/Crypto/';

export default defineConfig({
  testDir: './tests',
  timeout: 60000,
  fullyParallel: false,

  use: {
    baseURL,
    headless: true,
  },

  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});