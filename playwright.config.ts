import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'corepack pnpm exec vite preview apps/preview --config apps/preview/vite.config.mts --host 127.0.0.1 --port 4174 --strictPort',
    url: 'http://127.0.0.1:4174/preview/',
  },
});
