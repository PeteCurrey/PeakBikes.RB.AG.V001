import { defineConfig } from '@playwright/test'

const baseURL = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3100'

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL,
    trace: 'off',
  },
  ...(process.env.PLAYWRIGHT_BASE_URL
    ? {}
    : {
        webServer: {
          command: 'npx next start -p 3100 -H 127.0.0.1',
          url: 'http://127.0.0.1:3100',
          reuseExistingServer: false,
          timeout: 60_000,
        },
      }),
})
