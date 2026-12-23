#!/usr/bin/env node
/**
 * Takes the picture in the README again, from the running app with its sample data.
 *
 *   npm run local               in one terminal
 *   node design/overview.cjs    in another. Writes docs/overview.jpg
 *
 * Needs Chrome. CHROME_PATH is for computers that keep it somewhere unusual.
 */
const path = require('node:path');
const { chromium } = require('playwright-core');

const SITE = 'http://localhost:3000';
const target = path.join(__dirname, '..', 'docs', 'overview.jpg');
const WIDE = { width: 1280, height: 720 };
const PHONE = { width: 390, height: 844 };
const DAWN = '2026-12-23T03:25:00Z';

/** What to show: where, in which language, by day or by night. A `card` is found by its name and opened. */
const WIDE_SHOTS = [
  { to: '/', language: 'en' },
  { to: '/explore', language: 'ar' },
];
const PHONE_SHOTS = [
  { to: '/home', language: 'en', at: DAWN },
  { to: `/explore?text=${encodeURIComponent('قهوة')}`, language: 'ar' },
  { card: 'Marina Roasters', of: 'places', language: 'en' },
  { to: '/explore?view=map', language: 'ar', isNight: true },
  { card: 'مخيم حافة الكثبان', of: 'places', language: 'ar', isNight: true },
  { card: 'سوق الميناء الليلي', of: 'events', language: 'ar' },
];

async function shoot(browser, viewport, { to, card, of, language, isNight = false, at }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2, colorScheme: isNight ? 'dark' : 'light' });
  await context.addInitScript((value) => localStorage.setItem('app.language', value), language);
  const page = await context.newPage();
  if (at) await page.clock.setFixedTime(new Date(at));
  await page.goto(`${SITE}${to ?? `/explore?text=${encodeURIComponent(card)}`}`);
  if (card) {
    const link = page.locator(`a[href^="/${of}/"]`, { hasText: card }).first();
    await page.goto(`${SITE}${await link.getAttribute('href')}`);
  }
  // Lists and pictures arrive one after the other.
  await page.waitForTimeout(3500);
  const picture = await page.screenshot();
  await context.close();
  return `data:image/png;base64,${picture.toString('base64')}`;
}

/** Two windows above, six phones below. The browser lays them out. */
const sheet = (wide, phones) => `<!doctype html><style>
  body { margin: 0; padding: 67px; width: 1866px; background: #dee9e6; display: grid; gap: 50px }
  div { display: grid; gap: 42px } .phones { grid-template-columns: repeat(6, 1fr); gap: 31px } .wide { grid-template-columns: 1fr 1fr }
  img { display: block; width: 100%; border-radius: 15px; box-shadow: 0 16px 34px rgb(9 42 48 / .2) } .phones img { border-radius: 30px }
</style><div class="wide">${wide}</div><div class="phones">${phones}</div>`;

async function main() {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] } : { channel: 'chrome' });
  const images = async (viewport, shots) => {
    const pictures = [];
    for (const shot of shots) pictures.push(`<img src="${await shoot(browser, viewport, shot)}">`);
    return pictures.join('');
  };
  const page = await browser.newPage({ viewport: { width: 2000, height: 1000 } });
  await page.setContent(sheet(await images(WIDE, WIDE_SHOTS), await images(PHONE, PHONE_SHOTS)));
  await page.screenshot({ path: target, type: 'jpeg', quality: 86, fullPage: true });
  await browser.close();
  console.log(`Wrote ${path.relative(process.cwd(), target)}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
