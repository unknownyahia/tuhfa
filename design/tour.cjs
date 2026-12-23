#!/usr/bin/env node
/**
 * Films the walk in the README: two phones side by side, one in English by day and one in Arabic at night.
 * Both run the demo, so everything on them is the app itself.
 *
 *   npm run env -- demo && npm run web:build && node design/tour.cjs        writes docs/tour.gif
 *
 * Needs Chrome and ffmpeg. CHROME_PATH is for computers that keep Chrome somewhere unusual.
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright-core');

const { tagline, taglineAr } = require('../mobile/src/shared/brand.json');
const { FOLDER, serve } = require('../tests/support/site.cjs');

const root = path.join(__dirname, '..');
const PORT = 3200;
const STAGE = { width: 960, height: 600 };
const FRAMES_A_SECOND = 12.5;
const SCALE = 0.62;
/** Two names for this computer, so that each phone keeps its own language. */
const PHONES = [
  { host: '127.0.0.1', language: 'en', hour: 9, isNight: false },
  { host: 'localhost', language: 'ar', hour: 17, isNight: true },
];

const face = (family, file) => `@font-face { font-family: ${family}; src: url(/fonts/${file}); }`;
const page = `<!doctype html><meta charset="utf-8"><style>
  ${face('Title', 'Kufam-Bold.ttf')} ${face('Text', 'IBMPlexSansArabic-Regular.ttf')}
  body { margin: 0; width: ${STAGE.width}px; height: ${STAGE.height}px; background: linear-gradient(160deg, #f3f8f7, #e3efed); color: #0f2a2e; overflow: hidden; }
  #words { position: absolute; left: 44px; top: 196px; width: 320px; }
  h1 { font: 34px/42px Title; letter-spacing: -.4px; margin: 0 0 14px; text-wrap: balance; } p { font: 18px/28px Text; margin: 0; color: #48646a; }
  #ar { direction: rtl; font: 24px/38px Title; color: #c2185b; margin-top: 22px; text-wrap: balance; }
  .phone { position: absolute; top: 26px; width: ${390 * SCALE}px; height: ${844 * SCALE}px; border: 7px solid #10272c; border-radius: 40px; overflow: hidden; box-shadow: 0 18px 40px rgba(15, 42, 46, .22); background: #fff; }
  .phone iframe { width: 390px; height: 844px; border: 0; transform: scale(${SCALE}); transform-origin: 0 0; }
  .touch { pointer-events: none; position: absolute; width: 34px; height: 34px; margin: -17px; border-radius: 50%; background: rgba(194, 24, 91, .32); border: 2px solid rgba(255, 255, 255, .9); box-shadow: 0 0 0 1px rgba(194, 24, 91, .5); display: none; }
</style><div id="words"><h1></h1><p></p><div id="ar"></div></div>
${PHONES.map(({ host }, at) => `<div class="phone" style="left:${404 + at * 278}px"><iframe name="${host}" src="http://${host}:${PORT}${FOLDER}/home"></iframe></div>`).join('')}
${PHONES.map((_, at) => `<div class="touch" id="touch${at}"></div>`).join('')}`;

/** Each phone has its own hour, its own light and its own language. */
function dress({ phones, today }) {
  const phone = phones.find(({ host }) => host === location.hostname);
  if (!phone || window === window.top) return;
  localStorage.setItem('app.language', phone.language);
  const shift = Date.parse(`${today}T${String(phone.hour).padStart(2, '0')}:10:00Z`) - Date.now();
  const RealDate = Date;
  window.Date = class extends RealDate {
    constructor(...about) {
      super(...(about.length ? about : [RealDate.now() + shift]));
    }
    static now = () => RealDate.now() + shift;
  };
  const ask = window.matchMedia.bind(window);
  window.matchMedia = (question) => {
    const answer = ask(question);
    return /prefers-color-scheme/.test(question) ? new Proxy(answer, { get: (real, name) => (name === 'matches' ? /dark/.test(question) === phone.isNight : typeof real[name] === 'function' ? real[name].bind(real) : real[name]) }) : answer;
  };
  // The bar of the demo stays out of the picture. The film changes the person through it all the same.
  new MutationObserver(() => {
    const bar = document.querySelector('[role=radiogroup]')?.parentElement;
    if (bar) bar.style.cssText += ';position:absolute;opacity:0;pointer-events:none;height:0;min-height:0;overflow:hidden';
  }).observe(document, { childList: true, subtree: true });
}

/** Moves the list on the phone until the node is in the middle: away from the button "Map", which floats above the end. */
function bring(node) {
  const box = node.getBoundingClientRect();
  let list = node.parentElement;
  while (list && !(/auto|scroll/.test(getComputedStyle(list).overflowY) && list.scrollHeight > list.clientHeight)) list = list.parentElement;
  if (box.bottom > window.innerHeight - 180) list?.scrollBy(0, box.top + box.height / 2 - window.innerHeight / 2);
}

async function film() {
  const frames = fs.mkdtempSync(path.join(os.tmpdir(), 'film-'));
  const site = await serve(PORT, { likePages: true });
  const stage = http
    .createServer((request, response) => {
      const font = /^\/fonts\/([\w-]+\.ttf)$/.exec(request.url)?.[1];
      response.writeHead(200, { 'Content-Type': font ? 'font/ttf' : 'text/html; charset=utf-8' });
      response.end(font ? fs.readFileSync(path.join(root, 'mobile/assets/native/fonts', font)) : page);
    })
    .listen(PORT + 1);
  // In a process of its own, Chrome would draw the second phone in the wrong size.
  const args = ['--disable-site-isolation-trials', '--disable-features=IsolateOrigins,site-per-process'];
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox', ...args] } : { channel: 'chrome', args });
  const context = await browser.newContext({ viewport: STAGE, deviceScaleFactor: 2, timezoneId: 'Asia/Qatar' });
  await context.addInitScript(dress, { phones: PHONES, today: new Date().toISOString().slice(0, 10) });
  const tab = await context.newPage();
  await tab.goto(`http://127.0.0.1:${PORT + 1}/`);
  const phones = PHONES.map(({ host }) => tab.frame({ name: host }));

  let count = 0;
  const shoot = async (seconds) => {
    const picture = await tab.screenshot({ type: 'jpeg', quality: 96 });
    const until = count + Math.max(1, Math.round(seconds * FRAMES_A_SECOND));
    for (; count < until; count += 1) fs.writeFileSync(path.join(frames, `${String(count).padStart(4, '0')}.jpg`), picture);
  };
  const both = (work) => Promise.all(phones.map(work));
  const say = (title, words, arabic) =>
    tab.evaluate(([a, b, c]) => {
      document.querySelector('h1').textContent = a;
      document.querySelector('p').textContent = b;
      document.querySelector('#ar').textContent = c;
    }, [title, words, arabic]);
  /** Shows where the finger comes down, on both phones at once. */
  const touch = async (find) => {
    const targets = phones.map((phone, at) => find(phone, at === 1));
    await Promise.all(targets.map((target) => target.evaluate(bring)));
    const places = await Promise.all(targets.map((target) => target.boundingBox()));
    const mark = (isOn) =>
      tab.evaluate(([boxes, on]) => boxes.forEach((box, at) => (document.querySelector(`#touch${at}`).style.cssText = on ? `display:block;left:${box.x + box.width / 2}px;top:${box.y + box.height / 2}px` : '')), [places, isOn]);
    await mark(true);
    await shoot(0.35);
    await Promise.all(targets.map((target) => target.click()));
    await mark(false);
  };
  /** One phone after the other: there is one keyboard, and it writes where the cursor is. */
  const type = async (find, english, arabic, step = 2) => {
    for (let letters = step; letters < Math.max(english.length, arabic.length) + step; letters += step) {
      for (const [at, words] of [english, arabic].entries()) await find(phones[at], at === 1).fill(words.slice(0, letters));
      await shoot(0.09);
    }
    await tab.waitForTimeout(500);
  };
  const scroll = async (to, steps = 9) => {
    for (let step = 1; step <= steps; step += 1) {
      const part = step / steps;
      await both((phone) => phone.evaluate(([y, share]) => {
        const box = [...document.querySelectorAll('div')].filter((node) => node.scrollHeight > node.clientHeight + 100 && node.clientHeight > 400 && /auto|scroll/.test(getComputedStyle(node).overflowY) && node.checkVisibility()).at(-1);
        box.dataset.from ??= box.scrollTop;
        box.scrollTop = Number(box.dataset.from) + (y - Number(box.dataset.from)) * (share * share * (3 - 2 * share));
        if (share === 1) delete box.dataset.from;
      }, [to, part]));
      await shoot(0.07);
    }
  };
  const as = (role) => both((phone) => phone.locator('[role=radio]').filter({ has: phone.locator(`text=/^(${role})$/`) }).first().dispatchEvent('click'));
  const rest = () => tab.waitForTimeout(900);

  await both((phone) => phone.locator('a[href*="/updates/"]').first().waitFor());
  await rest();
  await say(tagline, 'Places, events and fresh updates from people who are there. In English and in Arabic.', taglineAr);
  await shoot(2.6);
  await scroll(620);
  await shoot(1.3);
  await scroll(0);

  await say('Typos are fine', '“cofee” still finds coffee. The search runs on the phone and knows both languages.', 'ابحث، حتى لو أخطأت في الكتابة');
  await touch((phone) => phone.locator('[role=button], a').filter({ hasText: /Search in English|ابحث بالعربية/ }).first());
  await rest();
  await type((phone) => phone.locator('input').filter({ visible: true }).first(), 'quiet cofee', 'مقهى هادي');
  await rest();
  await shoot(2.4);

  await say('See it on the map', 'This map is drawn by the app itself, from open data. No map service, no key.', 'شاهدها على الخريطة');
  await touch((phone) => phone.locator('[role=button]').filter({ hasText: /^(Map|الخريطة)$/ }).last());
  await rest();
  await shoot(1.6);
  await touch((phone) => phone.locator('.leaflet-marker-icon').filter({ hasText: /Quiet Page Cafe|مقهى الصفحة/ }).last());
  await rest();
  await shoot(1.8);

  await say('One place, everything about it', 'What it is like, when somebody checked it, and the way there.', 'كل شيء عن المكان');
  await touch((phone) => phone.locator('a[href$="/places/sample-quiet-page"]').filter({ visible: true }).last());
  await rest();
  await shoot(2.4);

  await say('Share what you see', 'Two lines and a place. Never your exact position.', 'شارك ما تراه');
  await as('Member|عضو');
  await rest();
  await type((phone) => phone.locator('input, textarea').filter({ visible: true }).nth(0), 'Window table is free', 'طاولة قرب النافذة');
  await type((phone) => phone.locator('input, textarea').filter({ visible: true }).nth(1), 'Quick wifi, and it is quiet.', 'المكان هادئ والإنترنت سريع.');
  await type((phone) => phone.locator('input').filter({ visible: true }).last(), 'Quiet', 'الصفحة', 3);
  await rest();
  await shoot(1);
  await touch((phone) => phone.locator('[role=button]').filter({ hasText: /Quiet Page Cafe|مقهى الصفحة/ }).filter({ visible: true }).last());
  await rest();
  await shoot(0.8);
  await touch((phone) => phone.locator('[role=button]').filter({ hasText: /^(Publish|نشر)$/ }).filter({ visible: true }).last());
  await rest();
  await shoot(1.8);

  await say('Everyone sees it at once', 'The backend checks it, writes it once, and every open phone shows it.', 'ويراه الجميع في الحال');
  await as('Guest|زائر');
  await rest();
  await shoot(3.2);

  await browser.close();
  site.close();
  stage.close();
  const out = path.join(root, 'docs', 'tour.gif');
  const filter = `scale=${STAGE.width}:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`;
  const { status, stderr } = spawnSync('ffmpeg', ['-y', '-framerate', String(FRAMES_A_SECOND), '-i', path.join(frames, '%04d.jpg'), '-filter_complex', filter, '-loop', '0', out], { encoding: 'utf8' });
  if (status !== 0) throw new Error(stderr.slice(-800));
  fs.rmSync(frames, { recursive: true });
  console.log(`docs/tour.gif: ${Math.round(count / FRAMES_A_SECOND)} seconds, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
}

film().catch((error) => {
  console.error(error);
  process.exit(1);
});
