// Draws the image a shared link shows, one per language, into static/share/. The words come
// from the catalogs and the look from the site: a cream ticket on the cobalt ground, in the
// site's own faces. Run it with `npm run share-image` after changing `share` in a catalog; it
// uses the browser Playwright installs for the end-to-end tests.
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { en } from '#ui/i18n/en.ts';
import { es } from '#ui/i18n/es.ts';
import { LOCALES } from '#ui/i18n/locale.ts';
import { SHARE_IMAGE, SITE_URL } from '#ui/seo.ts';

const OUT = 'static/share';
const font = (file: string) =>
  `data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${file}`).toString('base64')}`;
const DISPLAY = font('alfa-slab-one/files/alfa-slab-one-latin-400-normal.woff2');
const TEXT = font('dm-mono/files/dm-mono-latin-500-normal.woff2');

const html = (headline: string) => `<!doctype html>
<html><head><style>
  @font-face { font-family: Display; src: url(${DISPLAY}); }
  @font-face { font-family: Text; src: url(${TEXT}); }
  * { box-sizing: border-box; margin: 0; }
  body {
    width: ${SHARE_IMAGE.width}px; height: ${SHARE_IMAGE.height}px; background: #2438e0;
    display: flex; flex-direction: column; justify-content: center; padding: 0 88px;
  }
  .wordmark { font: 96px/1 Display; color: #ffd23f; margin-bottom: 44px; }
  .ticket {
    background: #fff3d6; color: #121212; box-shadow: 14px 14px 0 #121a66;
    padding: 40px 48px; max-width: 960px; font: 52px/1.15 Display;
  }
  .host { font: 500 26px/1 Text; color: #fff3d6; margin-top: 52px; }
</style></head><body>
  <div class="wordmark">synopsia</div>
  <div class="ticket">${headline}</div>
  <div class="host">${new URL(SITE_URL).host}</div>
</body></html>`;

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: SHARE_IMAGE, deviceScaleFactor: 1 });
for (const locale of LOCALES) {
  await page.setContent(html({ en, es }[locale].share.headline));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${OUT}/${locale}.png` });
  console.log(`${OUT}/${locale}.png`);
}
await browser.close();
