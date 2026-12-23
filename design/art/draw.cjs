#!/usr/bin/env node
/**
 * Draws the pictures of the app again from their sources in this folder.
 *
 *   node design/art/draw.cjs                 all of them
 *   node design/art/draw.cjs coffee bay-day  only these
 *
 * Writes mobile/assets/art/<name>.webp. plates.mjs has one scene for each category, hero.mjs the
 * bay in its four lights. Each scene is code that returns an SVG. Needs Chrome. A category also gets
 * <name>-card.webp, which is a third of the size and all that lists need.
 */
const path = require('node:path');
const { chromium } = require('playwright-core');
const sharp = require('../../functions/node_modules/sharp');

const target = path.join(__dirname, '..', '..', 'mobile', 'assets', 'art');
const CARD_WIDTH = 840;
const widthOf = (name) => (name.endsWith('-wide') ? 2200 : name.startsWith('bay-') ? 1170 : 1080);

async function main(wanted) {
  const scenes = { ...(await import('./plates.mjs')).scenes, ...(await import('./hero.mjs')).scenes };
  const names = wanted.length > 0 ? wanted : Object.keys(scenes);
  const unknown = names.filter((name) => !scenes[name]);
  if (unknown.length > 0) {
    throw new Error(`Unknown: ${unknown.join(', ')}. There are: ${Object.keys(scenes).join(', ')}`);
  }

  const options = { args: ['--force-color-profile=srgb', '--no-sandbox'] };
  const browser = await chromium.launch(process.env.CHROME_PATH ? { ...options, executablePath: process.env.CHROME_PATH } : { ...options, channel: 'chrome' });
  for (const name of names) {
    const scene = scenes[name]();
    const width = widthOf(name);
    const height = Math.round((scene.H * width) / scene.W);
    const page = await browser.newPage({ viewport: { width, height } });
    await page.setContent(`<body style="margin:0"><style>svg{display:block;width:${width}px;height:${height}px}</style>${scene.svg()}</body>`);
    const drawn = sharp(await page.screenshot());
    const save = async (picture, file, quality) => {
      const { size, width: w, height: h } = await picture.webp({ quality, effort: 6 }).toFile(path.join(target, file));
      console.log(`${file}  ${w} x ${h}, ${Math.round(size / 1024)} KB`);
    };
    await save(drawn.clone(), `${name}.webp`, 78);
    if (!name.startsWith('bay-')) {
      await save(drawn.clone().resize(CARD_WIDTH), `${name}-card.webp`, 72);
    }
    await page.close();
  }
  await browser.close();
}

main(process.argv.slice(2)).catch((error) => {
  console.error(error.message);
  process.exit(1);
});
