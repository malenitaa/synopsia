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
    // The film catalog and the reference population of the tests are small synthetic ones, not
    // the ones built from Wikidata and MovieLens.
    env: {
      CATALOG_FILE: 'test/fixtures/catalog/films.json',
      POPULATION_FILE: 'test/fixtures/population/reference.json',
      SIMILAR_FILE: 'test/fixtures/population/similar.json',
      LABELS_FILE: 'test/fixtures/catalog/labels.json',
      RARITY_FILE: 'test/fixtures/population/rarity.json',
      SHOWTIMES_FILE: 'test/fixtures/showtimes/sitedigo.json',
    },
    reuseExistingServer: !process.env.CI,
  },
});
