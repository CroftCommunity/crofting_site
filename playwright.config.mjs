import { defineConfig, devices } from '@playwright/test';

// The built site, served twice by croft-pwa's test server: as croft.ing serves it, and from the
// kind of address a pull request preview has.
const SERVER = 'node node_modules/croft-pwa/tools/serve.mjs dist';
const ROOT_PORT = 4273;
const PREVIEW_PORT = 4274;
const PREVIEW = '/pr-preview/pr-1';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { ...devices['Desktop Chrome'], trace: 'on-first-retry' },
  projects: [
    { name: 'site', testMatch: /pages\.spec\.mjs/, use: { baseURL: `http://localhost:${ROOT_PORT}/` } },
    { name: 'counting', testMatch: /counting\.spec\.mjs/, use: { baseURL: `http://localhost:${ROOT_PORT}/` } },
    { name: 'sending', testMatch: /sending\.spec\.mjs/ }, // answers for croft.ing itself
    { name: 'preview', testMatch: /preview\.spec\.mjs/, use: { baseURL: `http://localhost:${PREVIEW_PORT}${PREVIEW}/` } },
  ],
  // Never an already running server: it could be serving another build.
  webServer: [
    { command: `${SERVER} ${ROOT_PORT}`, url: `http://localhost:${ROOT_PORT}/`, reuseExistingServer: false },
    { command: `BASE=${PREVIEW} ${SERVER} ${PREVIEW_PORT}`, url: `http://localhost:${PREVIEW_PORT}${PREVIEW}/`, reuseExistingServer: false },
  ],
});
