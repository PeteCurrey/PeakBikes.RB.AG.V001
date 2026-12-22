import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  timeout: 45_000,
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:3106',
    trace: 'off',
  },
  webServer: {
    command: 'npx next dev -p 3106 -H 127.0.0.1',
    cwd: process.cwd(),
    url: 'http://127.0.0.1:3106',
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
