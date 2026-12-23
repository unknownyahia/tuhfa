#!/usr/bin/env node
/**
 * Puts screens of both phone apps side by side for the README, from the pictures that the journeys leave.
 *
 *   npm run test:phones       on an iPhone simulator, then on an Android emulator. Or take GitHub's: Actions, Phone
 *                             apps, open a run, and put what is in its two files with pictures into tests/phones/pictures
 *   node design/phones.cjs    writes docs/phones.jpg
 *
 * Needs Chrome. CHROME_PATH is for computers that keep it somewhere unusual.
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { pictures } = require('../tests/support/phone.cjs');

const target = path.join(__dirname, '..', 'docs', 'phones.jpg');

/** Phone, journey and step. */
const SHOTS = [
  ['ios', 'guest', '1-home'],
  ['ios', 'member', '4-choosing-the-place'],
  ['ios', 'arabic', '6-place'],
  ['android', 'night', 'place'],
  ['android', 'guest', '4-map'],
  ['android', 'member', '7-the-update'],
];

function load([phone, journey, step]) {
  const folder = path.join(pictures, phone, journey);
  const file = fs.existsSync(folder) && fs.readdirSync(folder, { recursive: true }).find((name) => path.basename(name) === `${step}.png`);
  if (!file) {
    throw new Error(`There is no picture "${step}" of the journey "${journey}" on ${phone}. Run the journeys first: npm run test:phones`);
  }
  return `<img src="data:image/png;base64,${fs.readFileSync(path.join(folder, file), 'base64')}">`;
}

const sheet = (images) => `<!doctype html><style>
  body { margin: 0; padding: 56px 67px 62px; width: 1866px; background: #dee9e6; display: grid; grid-template-columns: repeat(6, 1fr); gap: 31px; align-items: start }
  img { display: block; width: 100%; border-radius: 32px; box-shadow: 0 16px 34px rgb(9 42 48 / .2) }
</style>${images}`;

async function main() {
  const images = SHOTS.map(load).join('');
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] } : { channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 2000, height: 700 } });
  await page.setContent(sheet(images));
  await page.screenshot({ path: target, type: 'jpeg', quality: 86, fullPage: true });
  await browser.close();
  console.log(`Wrote ${path.relative(process.cwd(), target)}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
