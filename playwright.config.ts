import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'corepack pnpm exec vite preview apps/preview --config apps/preview/vite.config.mts --host 127.0.0.1 --port 4174 --strictPort',
      env: { PNW_PREVIEW_TEST_FIXTURES: 'true' },
      url: 'http://127.0.0.1:4174/preview/',
    },
    {
      command: 'corepack pnpm exec vite apps/preview --config apps/preview/vite.config.mts --host 127.0.0.1 --port 4175 --strictPort',
      env: { VITE_API_BASE_URL: 'http://127.0.0.1:4175', VITE_FISH_ID_PREVIEW: 'true' },
      url: 'http://127.0.0.1:4175/preview/',
    },
    {
      command: 'corepack pnpm exec vite apps/preview --config apps/preview/vite.config.mts --host 127.0.0.1 --port 4176 --strictPort',
      env: { RELEASE_CHANNEL: 'stable', VITE_API_BASE_URL: '' },
      url: 'http://127.0.0.1:4176/',
    },
  ],
});
