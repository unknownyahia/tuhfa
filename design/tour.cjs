#!/usr/bin/env node
/**
 * Films the GIF in the README: one evening in the sample town, on the real website with the real backend. Noor looks for
 * a quiet cafe and shares what she finds. On Yousef's phone, in Arabic and at night, it appears at once. Then the desert
 * without a network, the big screen, an organizer's new event, and the team at its desk. Every screen in it is the product.
 *
 *   npm run film                        writes docs/tour.gif, 5 minutes
 *   FILM_KEEP=1 node design/tour.cjs    only the pictures, and says in which folder
 *   node design/tour.cjs <folder>       makes the GIF from such a folder
 *
 * Needs Chrome, ffmpeg and gifsicle. CHROME_PATH and GIFSICLE_PATH are for computers that keep them somewhere unusual.
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { tagline, taglineAr } = require('../mobile/src/shared/brand.json');
const { env } = require('../scripts/emulators.cjs');
const { moveClock } = require('./clock.cjs');

const root = path.join(__dirname, '..');
const out = path.join(root, 'docs', 'tour.gif');
const DEMO = 'unknownyahia.github.io/tuhfa';
/** Twenty pictures a second. GIF counts in hundredths of a second. */
const FRAME = 0.05;
const STAGE = { width: 1200, height: 900 };
const PHONE = { width: 390, height: 844 };
const COMPUTER = { width: 1280, height: 800 };
/** Around a phone, and the bar over a computer's window. */
const BEZEL = 9;
const BAR = 28;

/** Colours of the app, from mobile/src/ui/theme.ts: the field, titles, reading, Arabic. */
const DARK = { title: '#FFFFFF', text: '#D3E6E4', arabic: '#FFB3CE' };
const LIGHT = { title: '#0F2A2E', text: '#35504F', arabic: '#C2185B' };
const FIELD = {
  sea: { ground: '#0E6B75', ...DARK },
  night: { ground: '#0C2F39', ...DARK },
  accent: { ground: '#B0144F', ...DARK, text: '#FCDDE8', arabic: '#FFD2E1' },
  shoal: { ground: '#DDF0EE', ...LIGHT },
  land: { ground: '#F6EFE2', ...LIGHT },
  rose: { ground: '#FCE8EF', ...LIGHT },
  karak: { ground: '#FDF0D8', ...LIGHT },
  sidra: { ground: '#E2F2E8', ...LIGHT },
};

/** Where things stand on the stage: the size of the page, and how large it is shown. */
const SHORT = { width: 390, height: 760 };
const LAYOUT = {
  cover: { words: { left: 56, width: 400 }, one: { left: 482, top: 148, scale: 0.815, size: PHONE }, other: { left: 834, top: 148, scale: 0.815, size: PHONE } },
  one: { words: { left: 64, width: 590 }, one: { left: 732, top: 25, scale: 0.985, size: PHONE } },
  two: { words: { left: 48, width: 350 }, one: { left: 424, top: 148, scale: 0.88, size: SHORT }, other: { left: 801, top: 148, scale: 0.88, size: SHORT } },
  wide: { words: { left: 74, width: 1052 }, computer: { left: 74, top: 146, scale: 0.822, size: COMPUTER } },
  desk: { words: { left: 52, width: 1096 }, computer: { left: 52, top: 146, scale: 0.822, size: { width: 900, height: 800 } }, one: { left: 822, top: 146, scale: 0.79, size: PHONE } },
};

const CHAPTERS = [
  { name: 'Start', isCover: true, layout: 'cover', field: 'sea', title: tagline, words: 'Places, events and fresh updates from people who are there. For iPhone, Android and the web.', arabic: taglineAr },
  { name: 'Tonight', layout: 'one', field: 'night', title: 'What is good tonight', words: 'Home follows the hour of the day. It shows what people have just shared, and what is on.', arabic: 'إلى أين الليلة؟' },
  { name: 'Search', layout: 'one', field: 'shoal', title: 'Typos are fine', words: '“cofee” still finds coffee. The search runs on the phone and knows both languages.', arabic: 'ابحث، حتى لو أخطأت في الكتابة' },
  { name: 'Map', layout: 'one', field: 'land', title: 'See it on the map', words: 'Where it glows, something is happening right now. The app draws this map itself, from open data.', arabic: 'شاهدها على الخريطة' },
  { name: 'Place', layout: 'one', field: 'accent', title: 'Everything about a place', words: 'What it is like, who checked it and when, and what people say about it today.', arabic: 'كل شيء عن المكان' },
  { name: 'Share', layout: 'one', field: 'rose', title: 'Share what you see', words: 'Two lines are enough. Others see the place, and never your exact position.', arabic: 'شارك ما تراه' },
  { name: 'Live', layout: 'two', people: ['Noor', 'Yousef'], field: 'shoal', title: 'Everyone sees it at once', words: 'Noor publishes. On Yousef’s phone it appears the same moment, and so does his answer on hers.', arabic: 'ويراه الجميع في الحال' },
  { name: 'Offline', layout: 'one', field: 'land', title: 'No signal in the desert', words: 'What was loaded last is still there. The search and the map go on working.', arabic: 'وحتى بلا إنترنت' },
  { name: 'Web', layout: 'wide', field: 'karak', title: 'The same code on a big screen', words: 'The website is the same app, with the list beside the map.', arabic: 'وعلى الشاشة الكبيرة' },
  { name: 'Arabic', layout: 'wide', field: 'karak', title: 'One press, and it all turns round', words: 'The whole page runs from right to left: the lists, the buttons and the pictures.', arabic: 'وبالعربية بلمسة' },
  { name: 'Night', layout: 'wide', field: 'night', title: 'Dark when your device is dark', words: 'The map and every colour have a night of their own.', arabic: 'ولليل ألوانه' },
  { name: 'Events', layout: 'two', people: ['Harbor House', 'Yousef'], field: 'rose', title: 'Put on an event', words: 'Harbor House writes it in two languages. Its plan says how many events it may promote, and those are marked.', arabic: 'ولأصحاب الفعاليات' },
  { name: 'Team', layout: 'desk', field: 'sidra', title: 'A desk for the team', words: 'Somebody reports an update. Mariam decides, says why, and it is gone everywhere.', arabic: 'مكتب لفريق العمل' },
  { name: 'End', isCover: true, layout: 'cover', field: 'sea', title: 'Try it now, in your browser', words: DEMO, arabic: 'جرّبها الآن' },
];

const font = (family, file) =>
  `@font-face { font-family: ${family}; src: url(data:font/ttf;base64,${fs.readFileSync(path.join(root, 'mobile/assets/native/fonts', file), 'base64')}); }`;
const page = () => `<!doctype html><meta charset="utf-8"><style>
  ${font('Title', 'Kufam-Bold.ttf')} ${font('Text', 'IBMPlexSansArabic-Regular.ttf')} ${font('Strong', 'IBMPlexSansArabic-SemiBold.ttf')}
  body { margin: 0; width: ${STAGE.width}px; height: ${STAGE.height}px; overflow: hidden; background: var(--ground); color: var(--text); font: 27px/41px Text; }
  #words { position: absolute; top: 0; height: 776px; display: flex; flex-direction: column; justify-content: center; }
  h1 { font: 58px/66px Title; letter-spacing: -.8px; margin: 0 0 22px; color: var(--title); text-wrap: balance; }
  p { margin: 0; text-wrap: pretty; }
  #ar { direction: rtl; font: 36px/56px Title; color: var(--arabic); margin-top: 30px; text-wrap: balance; }
  #mark { display: none; width: 118px; margin-bottom: 34px; }
  .cover #mark { display: block; } .cover h1, .two h1 { font-size: 46px; line-height: 54px; } .cover #words, .two #words { font-size: 24px; line-height: 37px; }
  .cover #ar, .two #ar { font-size: 31px; line-height: 48px; }
  .end p { font-family: Strong; color: #fff; }
  .wide #words, .desk #words { top: 18px; height: 116px; display: grid; grid-template-columns: auto 1fr; align-content: center; column-gap: 40px; font-size: 24px; line-height: 34px; }
  .wide h1, .desk h1 { font-size: 42px; line-height: 50px; margin: 0 0 8px; } .wide #ar, .desk #ar { grid-column: 2; grid-row: 1; margin: 0; font-size: 32px; line-height: 50px; } .wide p, .desk p { grid-column: 1 / 3; }
  #chapters { position: absolute; bottom: 24px; display: flex; flex-wrap: wrap; gap: 10px 27px; margin: 0; padding: 0; list-style: none; font: 21px/26px Text; color: var(--text); }
  #chapters li { position: relative; padding-top: 14px; opacity: .72; } #chapters .now { font-family: Strong; color: var(--title); opacity: 1; }
  #chapters .now::before, #chapters .now::after { content: ''; position: absolute; top: 2px; left: calc(50% - 9px); width: 7px; height: 7px; border-radius: 50%; background: var(--arabic); } #chapters .now::after { left: calc(50% + 2px); }
  .two #chapters { font-size: 17px; gap: 10px 12px; } .wide #chapters, .desk #chapters { bottom: 12px; } .cover #chapters { display: none; }
  .device { position: absolute; display: none; box-sizing: content-box; overflow: hidden; background: #0F2A2E; } .device img { display: block; }
  .phone { border: ${BEZEL}px solid #0F2A2E; border-radius: 50px; outline: 2px solid rgba(255, 255, 255, .2); } .phone img { border-radius: 41px; }
  .name { position: absolute; display: none; font: 25px/34px Strong; color: var(--title); }
  #computer { border-radius: 16px; background: #0F2A2E; } #computer::before { content: ''; display: block; height: ${BAR}px; background: radial-gradient(circle at 22px 14px, #FF7FAE 5px, transparent 6px), radial-gradient(circle at 40px 14px, #F5BD63 5px, transparent 6px), radial-gradient(circle at 58px 14px, #86D3A8 5px, transparent 6px); }
  #finger { position: absolute; display: none; width: 46px; height: 46px; margin: -26px; border: 3px solid #fff; border-radius: 50%; background: rgba(15, 42, 46, .38); outline: 2px solid rgba(15, 42, 46, .3); }
  #pointer { position: absolute; display: none; width: 34px; }
  #ring { position: absolute; display: none; box-sizing: border-box; border: 5px solid #FF7FAE; border-radius: 18px; }
</style><body>
<div id="words"><svg id="mark" viewBox="0 0 40 32" fill="none"><path d="M5 13c0 10.5 6.5 15 15 15s15-4.5 15-15" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/><circle cx="14.5" cy="6.5" r="3.7" fill="#fff"/><circle cx="25.5" cy="6.5" r="3.7" fill="#fff"/></svg><h1></h1><p></p><div id="ar"></div></div>
<ul id="chapters">${CHAPTERS.filter(({ isCover }) => !isCover).map(({ name }) => `<li>${name}</li>`).join('')}</ul>
<div class="device" id="computer"><img></div><div class="device phone" id="one"><img></div><div class="device phone" id="other"><img></div>
<div class="name" id="name-one"></div><div class="name" id="name-other"></div>
<div id="ring"></div><div id="finger"></div><svg id="pointer" viewBox="0 0 24 24"><path d="M4 2l15 12.2-7 .7 4 7.2-3.2 1.7-3.9-7.3L4 21z" fill="#0F2A2E" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

/** Runs in the page: scrolls a part of the way to where a heading stands at the top. */
function scrollPart([heading, room, part]) {
  const list = [...document.querySelectorAll('div')].filter((node) => node.scrollHeight > node.clientHeight + 100 && node.clientHeight > 400 && /auto|scroll/.test(getComputedStyle(node).overflowY) && node.checkVisibility()).at(-1);
  if (!list.dataset.from) {
    const goal = [...list.querySelectorAll('h1, h2, h3, h4')].find((node) => node.textContent === heading);
    list.dataset.from = list.scrollTop;
    list.dataset.to = Math.min(list.scrollHeight - list.clientHeight, list.scrollTop + goal.getBoundingClientRect().top - list.getBoundingClientRect().top - room);
  }
  const [from, to] = [Number(list.dataset.from), Number(list.dataset.to)];
  list.scrollTop = from + (to - from) * (part * part * (3 - 2 * part));
  if (part === 1) delete list.dataset.from;
}

async function film() {
  const { start, stop, visitor } = require('../tests/support/browser.cjs');
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'film-'));
  await start();

  const someone = async (options = {}) => {
    const person = await visitor({ ...PHONE, deviceScaleFactor: 2, expected: [/./], ...options });
    await person.context.addInitScript(moveClock, Number(process.env.FILM_CLOCK_MS));
    return person;
  };
  const stage = (await visitor({ ...STAGE })).page;
  await stage.setContent(page());

  let chapter = -1;
  let layout = LAYOUT.cover;
  let count = 0;
  /** Who uses which device at the moment. */
  let cast = {};
  const seconds = {};

  const scene = async (name, devices) => {
    chapter = CHAPTERS.findIndex((one) => one.name === name);
    const { field, title, words, arabic, people: names = [] } = CHAPTERS[chapter];
    layout = LAYOUT[CHAPTERS[chapter].layout];
    cast = devices;
    count = 0;
    for (const [id, { page: shown }] of Object.entries(cast)) await shown.setViewportSize(layout[id].size);
    await calm(...Object.values(cast));
    fs.mkdirSync(path.join(folder, String(chapter).padStart(2, '0')));
    await stage.evaluate(([about, places, colours]) => {
      document.body.className = `${about.layout} ${about.name === 'End' ? 'end' : ''}`;
      for (const [key, value] of Object.entries(colours)) document.body.style.setProperty(`--${key}`, value);
      document.querySelector('h1').textContent = about.title;
      document.querySelector('p').textContent = about.words;
      document.querySelector('#ar').textContent = about.arabic;
      for (const one of document.querySelectorAll('#words, #chapters')) one.style.cssText = `left:${places.words.left}px;width:${places.words.width}px`;
      for (const one of document.querySelectorAll('#chapters li')) one.className = one.textContent === about.name ? 'now' : '';
      for (const id of ['computer', 'one', 'other']) {
        const at = places[id];
        const device = document.getElementById(id);
        device.style.cssText = at ? `display:block;left:${at.left}px;top:${at.top}px` : '';
        if (at) device.lastElementChild.style.cssText = `width:${at.size.width * at.scale}px;height:${at.size.height * at.scale}px`;
      }
      for (const [index, id] of ['one', 'other'].entries()) {
        const label = document.getElementById(`name-${id}`);
        label.textContent = about.names[index] ?? '';
        label.style.cssText = about.names[index] ? `display:block;left:${places[id].left + 14}px;top:${places[id].top - 44}px` : '';
      }
    }, [{ name, title, words, arabic, names, layout: CHAPTERS[chapter].layout }, layout, FIELD[field]]);
  };

  /** Takes the picture that is on the stage now, for so many seconds. */
  const shoot = async (time, devices = Object.keys(cast)) => {
    await Promise.all(devices.map(async (id) => {
      const picture = await cast[id].page.screenshot({ type: 'jpeg', quality: 96, caret: 'initial' });
      await stage.evaluate(([name, data]) => {
        const img = document.querySelector(`#${name} img`);
        img.src = `data:image/jpeg;base64,${data}`;
        return img.decode();
      }, [id, picture.toString('base64')]);
    }));
    const file = (number) => path.join(folder, String(chapter).padStart(2, '0'), `${String(number).padStart(4, '0')}.png`);
    const first = file(count);
    await stage.screenshot({ path: first });
    const times = Math.max(1, Math.round(time / FRAME));
    for (let more = 1; more < times; more += 1) fs.linkSync(first, file(count + more));
    count += times;
    seconds[CHAPTERS[chapter].name] = count * FRAME;
  };
  /** Pictures one after the other, until something has arrived by itself. */
  const watch = async (target) => {
    const latest = Date.now() + 20_000;
    while (!(await target.isVisible())) {
      if (Date.now() > latest) throw new Error(`This never came: ${target}`);
      await shoot(FRAME * 2);
    }
  };

  /** Where something on a device is on the stage. */
  const onStage = async (id, target) => {
    const box = await target.boundingBox();
    const at = layout[id];
    const [left, top] = id === 'computer' ? [at.left, at.top + BAR] : [at.left + BEZEL, at.top + BEZEL];
    return { left: left + box.x * at.scale, top: top + box.y * at.scale, width: box.width * at.scale, height: box.height * at.scale, x: left + (box.x + box.width / 2) * at.scale, y: top + (box.y + box.height / 2) * at.scale };
  };
  const put = (id, at) => stage.evaluate(([name, to]) => { document.getElementById(name).style.cssText = to ? `display:block;left:${to.x}px;top:${to.y}px` : ''; }, [id, at]);
  /** A ring around what has just arrived, so that the eye finds it. */
  const show = async (id, targets, time, room = 8) => {
    await shoot(FRAME);
    const boxes = await Promise.all(targets.map((target) => onStage(id, target)));
    const [left, top] = [Math.min(...boxes.map((box) => box.left)) - 8, Math.min(...boxes.map((box) => box.top)) - room];
    const [right, bottom] = [Math.max(...boxes.map((box) => box.left + box.width)) + 8, Math.max(...boxes.map((box) => box.top + box.height)) + room];
    await stage.evaluate(([style]) => { document.getElementById('ring').style.cssText = style; }, [`display:block;left:${left}px;top:${top}px;width:${right - left}px;height:${bottom - top}px`]);
    await shoot(time, []);
    await put('ring');
    await shoot(FRAME, []);
  };
  /** A finger on a phone, and then on the next one. */
  const touch = async (targets) => {
    for (const [id, target] of Object.entries(targets)) {
      await put('finger', await onStage(id, target));
      await shoot(0.4, []);
      await target.click();
      await put('finger');
    }
  };
  let mouse = { x: 700, y: 560 };
  /** The pointer of a computer goes there, and clicks. */
  const click = async (target) => {
    const from = mouse;
    const to = await onStage('computer', target);
    for (let step = 1; step <= 9; step += 1) {
      const part = 1 - (1 - step / 9) ** 2;
      mouse = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
      await put('pointer', mouse);
      await shoot(FRAME, []);
    }
    await shoot(0.25, []);
    await target.click();
  };
  const type = async (field, words, step = 2) => {
    for (let letters = step; letters < words.length + step; letters += step) {
      await field.fill(words.slice(0, letters));
      await shoot(FRAME * 2);
    }
  };
  /** Down to a heading, with some room over it. */
  const scroll = async (person, heading, { room = 24, time = 0.7, frame = FRAME } = {}) => {
    const steps = Math.round(time / frame);
    for (let step = 1; step <= steps; step += 1) {
      await person.page.evaluate(scrollPart, [heading, room, step / steps]);
      await shoot(frame);
    }
  };
  /** The wheel of the mouse over Doha, a quarter of a step at a time. */
  const closer = async (person, steps) => {
    const map = person.page.locator('.leaflet-container');
    const at = await map.boundingBox();
    await person.page.mouse.move(at.x + at.width / 2, at.y + at.height * 0.28);
    const to = await onStage('computer', map);
    mouse = { x: to.x, y: to.top + to.height * 0.28 };
    await put('pointer', mouse);
    for (let step = 1; step <= steps; step += 1) {
      await person.page.mouse.wheel(0, -10);
      await person.page.waitForTimeout(400);
      await shoot(0.1);
    }
  };
  const calm = (...people) => Promise.all(people.map(async (person) => { await person.settled(); await person.page.waitForTimeout(250); }));

  // Everybody takes their place before the film begins.
  const [noor, yousef, reader, guest, mariam, hessa, host] = await Promise.all([
    someone(), someone({ language: 'ar', night: true }), someone(), someone({ ...COMPUTER, deviceScaleFactor: 1.5 }), someone({ ...COMPUTER, deviceScaleFactor: 1.5 }), someone(), someone({ ...SHORT }),
  ]);
  await noor.signIn('member@example.test');
  await yousef.signIn('guide@example.test');
  await mariam.signIn('moderator@example.test');
  await hessa.signIn('private@example.test');
  await host.signIn('organizer@example.test');
  await yousef.go('/settings');
  await yousef.radio('العربية').click();
  await calm(yousef);
  await Promise.all([noor.go('/home'), yousef.go('/home'), guest.go('/'), mariam.go('/staff'), reader.go('/explore?text=hamour'), hessa.go('/explore?text=hamour')]);
  await calm(noor, yousef, guest, mariam, reader, hessa);
  for (const person of [reader, hessa]) await person.link(/hamour/).click();
  await calm(reader, hessa);
  await hessa.button('Report or block').click();
  await hessa.radio('Unsafe').click();
  await hessa.field('Add details (optional)').fill('The pier is closed at night.');
  await host.go('/organizer');
  await host.field('Title in English').fill('Pearl Diving Stories');
  await host.field('What to expect, in English').fill('Three captains tell how it was.');
  await host.field('Title in Arabic').fill('حكايات الغوص');
  await host.field('What to expect, in Arabic').fill('ثلاثة نواخذة يروون كيف كان.');
  await host.field('Where?').fill('Bay Steps');
  await host.button(/Bay Steps/).click();

  await scene('Start', { one: noor, other: yousef });
  await shoot(3);

  await scene('Tonight', { one: noor });
  await shoot(1.6);
  await scroll(noor, 'Tonight and this week', { room: 40 });
  await calm(noor);
  await shoot(1.2);
  await touch({ one: noor.link(/Open Poetry Evening/) });
  await calm(noor);
  await shoot(2.4);

  await noor.go('/home');
  await calm(noor);
  await scene('Search', { one: noor });
  await shoot(0.8);
  await touch({ one: noor.page.locator('[role=button], a').filter({ hasText: /Search in English/ }).filter({ visible: true }).first() });
  await calm(noor);
  await type(noor.page.locator('input').filter({ visible: true }).first(), 'quiet cofee', 1);
  await calm(noor);
  await shoot(2.8);

  await scene('Map', { one: noor });
  await shoot(0.5);
  await touch({ one: noor.page.locator('[role=button]').filter({ hasText: /^Map$/ }).filter({ visible: true }).last() });
  await calm(noor);
  await shoot(2);
  await touch({ one: noor.page.locator('.leaflet-marker-icon').filter({ hasText: /Quiet Page Cafe/ }).last() });
  await calm(noor);
  await shoot(1.8);

  await scene('Place', { one: noor });
  await shoot(0.4);
  await touch({ one: noor.page.locator('a[href$="/places/sample-quiet-page"]').filter({ visible: true }).last() });
  await calm(noor);
  await shoot(1.8);
  await touch({ one: noor.button('Save: Quiet Page Cafe') });
  await calm(noor);
  await shoot(1);
  await scroll(noor, 'Latest from here', { room: 420 });
  await calm(noor);
  await shoot(2.2);

  await scene('Share', { one: noor });
  await shoot(0.5);
  await touch({ one: noor.page.getByRole('link', { name: 'Share an update from here' }).or(noor.page.getByRole('button', { name: 'Share an update from here' })).filter({ visible: true }).first() });
  await calm(noor);
  await shoot(0.8);
  await type(noor.page.locator('input, textarea').filter({ visible: true }).nth(0), 'Window table is free');
  await type(noor.page.locator('input, textarea').filter({ visible: true }).nth(1), 'By the shelf. The wifi is quick.');
  await calm(noor);
  await shoot(1.2);

  await yousef.go('/home');
  await calm(yousef);
  await scene('Live', { one: noor, other: yousef });
  await shoot(1.6);
  await touch({ one: noor.button('Publish') });
  const row = yousef.link(/Window table is free/);
  await watch(row);
  await show('other', [row], 1.8, 0);
  await calm(noor, yousef);
  await touch({ one: noor.link('See your update').or(noor.button('See your update')).first(), other: row });
  await calm(noor, yousef);
  await shoot(1);
  await touch({ other: yousef.button(/^إعجاب/) });
  const like = noor.page.locator('[role=button]').filter({ hasText: /^1 like$/ }).filter({ visible: true }).first();
  await watch(like);
  await show('one', [like], 1);
  await type(yousef.page.locator('input, textarea').filter({ visible: true }).last(), 'أنا في الطريق!', 1);
  await touch({ other: yousef.button('إرسال') });
  const answer = noor.page.getByText('أنا في الطريق!').filter({ visible: true }).first();
  await watch(answer);
  await show('one', [noor.page.locator('div').filter({ hasText: /^YYousef/ }).filter({ visible: true }).last()], 1.6, 2);
  await calm(noor, yousef);
  await shoot(1.4);

  // The phone keeps the app and what it loaded last. Only the backend is out of reach.
  await noor.go('/explore');
  await calm(noor);
  await noor.context.route(/127\.0\.0\.1:(8080|5001|9099|9199)/, (route) => route.abort());
  await noor.page.reload();
  await noor.see(/You are offline/);
  await scene('Offline', { one: noor });
  await shoot(2);
  await type(noor.page.locator('input').filter({ visible: true }).first(), 'camp', 1);
  await calm(noor);
  await shoot(1.4);
  await touch({ one: noor.page.locator('[role=button]').filter({ hasText: /^Map$/ }).filter({ visible: true }).last() });
  await calm(noor);
  await shoot(1.6);
  await touch({ one: noor.page.locator('.leaflet-marker-icon').filter({ hasText: /Dune Edge Camp/ }).last() });
  await calm(noor);
  await shoot(0.8);
  await touch({ one: noor.page.locator('a[href$="/places/sample-dune-camp"]').filter({ visible: true }).last() });
  await calm(noor);
  await shoot(2.4);
  await noor.context.unroute(/127\.0\.0\.1:(8080|5001|9099|9199)/);

  await scene('Web', { computer: guest });
  await shoot(1.8);
  // Every picture of this movement is new from edge to edge, and that is most of the file. So it is short.
  await scroll(guest, 'What are you in the mood for?', { room: -400, time: 1.4, frame: 0.1 });
  await calm(guest);
  await shoot(1.4);
  await click(guest.link(/Outdoors/));
  await calm(guest);
  await shoot(1.2);
  await click(guest.button(/Outdoors/));
  await calm(guest);
  await shoot(0.8);
  await closer(guest, 8);
  await calm(guest);
  await shoot(1.8);

  await scene('Arabic', { computer: guest });
  await shoot(0.4, []);
  await click(guest.link('العربية').or(guest.button('العربية')).first());
  await calm(guest);
  await shoot(2.8);

  await guest.page.emulateMedia({ colorScheme: 'dark' });
  await calm(guest);
  await put('pointer');
  await scene('Night', { computer: guest });
  await shoot(2.8);

  await yousef.go('/home');
  await calm(yousef, host);
  await host.page.evaluate(scrollPart, ['Your events', 400, 1]);
  await yousef.page.setViewportSize(SHORT);
  await yousef.page.evaluate(scrollPart, ['الليلة وهذا الأسبوع', 60, 1]);
  await scene('Events', { one: host, other: yousef });
  await shoot(1.8);
  await scroll(host, 'New event', { room: 90 });
  await shoot(1.4);
  await scroll(host, 'New event', { room: -1200 });
  await calm(host);
  await shoot(1.2);
  await touch({ one: host.button('Publish event') });
  const event = yousef.link(/حكايات الغوص/);
  await watch(event);
  await show('other', [event], 2, 0);
  await calm(host, yousef);
  await scroll(host, 'Your events', { room: 400, time: 0.55 });
  await calm(host);
  await shoot(2);

  await scene('Team', { computer: mariam, one: reader });
  await shoot(1.4);
  await hessa.button('Send report').click();
  const report = mariam.button(/Good evening for hamour/);
  await watch(report);
  await show('computer', [report], 1, 0);
  await click(report);
  await calm(mariam);
  await shoot(1.6);
  const why = mariam.field(/Only our team sees this/);
  await why.scrollIntoViewIfNeeded();
  await calm(mariam);
  await shoot(0.4);
  await type(why, 'Sends people to a closed pier', 2);
  await click(mariam.button('Hide this'));
  const gone = reader.page.getByText('This is not available').filter({ visible: true }).first();
  await watch(gone);
  await calm(mariam, reader);
  await shoot(2);
  await put('pointer');
  await scroll(mariam, 'Numbers', { time: 1 });
  await calm(mariam);
  await shoot(2.6);

  await Promise.all([noor.go('/home'), yousef.go('/home')]);
  await calm(noor, yousef);
  await scene('End', { one: noor, other: yousef });
  await shoot(4);

  await stop();
  console.log(Object.entries(seconds).map(([name, time]) => `${name} ${time.toFixed(1)}`).join(', '));
  return folder;
}

/** Every chapter has its own 256 colours. */
function develop(folder) {
  const run = (file, args) => {
    const { error, status, stderr } = spawnSync(file, args, { encoding: 'utf8' });
    if (error || status !== 0) throw new Error(`${file}: ${error?.message ?? stderr.slice(-800)}`);
  };
  const parts = fs.readdirSync(folder).filter((name) => /^\d\d$/.test(name)).map((name) => {
    const part = path.join(folder, `${name}.gif`);
    const filter = 'split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle';
    run('ffmpeg', ['-y', '-framerate', String(1 / FRAME), '-i', path.join(folder, name, '%04d.png'), '-filter_complex', filter, part]);
    return part;
  });
  run(process.env.GIFSICLE_PATH ?? 'gifsicle', ['-O3', '--lossy=30', '--loopcount=forever', ...parts, '-o', out]);
  console.log(`docs/tour.gif: ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
}

/** Starts this again with the emulators around it, at ten past six in the evening in Qatar. */
function openTheTown() {
  const inQatar = new Date(Date.now() + 3 * 3_600_000);
  const evening = Date.UTC(inQatar.getUTCFullYear(), inQatar.getUTCMonth(), inQatar.getUTCDate(), 18, 10);
  const { status } = spawnSync(
    process.execPath,
    [path.join(root, 'node_modules/firebase-tools/lib/bin/firebase.js'), 'emulators:exec', '--project', 'demo-app', '--only', 'auth,firestore,functions,storage', '--log-verbosity', 'SILENT', 'node design/tour.cjs'],
    { cwd: root, stdio: 'inherit', env: { ...env, FILM_CLOCK_MS: String(evening - inQatar.getTime()), NODE_OPTIONS: `${env.NODE_OPTIONS} --require ${path.join(__dirname, 'clock.cjs')}` } }
  );
  process.exit(status ?? 1);
}

if (process.argv[2]) {
  develop(process.argv[2]);
} else if (process.env.FILM_CLOCK_MS) {
  film()
    .then((folder) => {
      if (process.env.FILM_KEEP) {
        console.log(folder);
      } else {
        develop(folder);
        fs.rmSync(folder, { recursive: true });
      }
      process.exit(0);
    })
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
} else {
  openTheTown();
}
