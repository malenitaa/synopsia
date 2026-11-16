import { defineConfig, devices } from '@playwright/test';

// Mobile first: flows are tested on a phone, not on a desktop.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: 'http://localhost:4173', trace: 'on-first-retry' },
  projects: [{ name: 'mobile', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173',
    port: 4173,
    // The film catalog of the tests is a small synthetic one, not the one built from Wikidata.
    env: { CATALOG_FILE: 'test/fixtures/catalog/films.json' },
    reuseExistingServer: !process.env.CI,
  },
});
