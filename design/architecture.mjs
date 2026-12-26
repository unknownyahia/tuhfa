#!/usr/bin/env node
/**
 * Draws how Tuhfa is built, on one sheet, by day and by night.
 *
 *   node design/architecture.mjs                   writes docs/architecture.png and docs/architecture-night.png
 *   node design/architecture.mjs --canvas <folder>  writes the boards for the design canvas
 *
 * Needs Chrome. CHROME_PATH is for computers that keep it somewhere unusual.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { board, DAY, DISPLAY, icon as kitIcon, ICONS, mark, NIGHT } from './canvas/kit.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { BREAKS } = require('../scripts/measure/mutations.cjs');
const asked = require('../scripts/measure/search.cjs').namesAsked();
const NAMES = asked.en + asked.ar;
const endpoints = fs.readFileSync(path.join(root, 'functions/src/endpoints.js'), 'utf8');
const CALLS = endpoints.match(/^exports\.\w+ = callable\(/gm).length;
const JOBS = endpoints.match(/^exports\.\w+ = on(Document|Schedule)\w*\(/gm).length;
const DEMO = JSON.parse(fs.readFileSync(path.join(root, 'mobile/env/demo.json'), 'utf8')).webOrigin.replace('https://', '');

const W = 1600;
const H = 1400;
/** Two columns, and the room between them for the arrows. */
const LEFT = 40;
const MIDDLE = 1040;
const GAP = 132;
const RIGHT = MIDDLE + GAP;
const SIDE = W - LEFT - RIGHT;

Object.assign(ICONS, {
  phone: ['M8 3h8a1.500 1.500 0 0 1 1.500 1.500v15A1.500 1.500 0 0 1 16 21H8a1.500 1.500 0 0 1-1.500-1.500v-15A1.500 1.500 0 0 1 8 3z', 'M11 18h2'],
  count: ['M4.500 20h15M7 20v-6M12 20V6M17 20v-9.500'],
  photo: ['M4 5.500h16v13H4z', 'M4.500 16.800l4.700-4.600 3.300 3.200 2.400-2.300 4.600 4.400', 'M15.700 8.300a1.100 1.100 0 1 0 0 2.200a1.100 1.100 0 1 0 0-2.200z'],
  key: ['M8 11.500a4 4 0 1 0 0 8a4 4 0 1 0 0-8z', 'M10.900 12.600L19 4.500M16 7.500l2.500 2.500M13.500 10l2 2'],
});

/** One piece of the sheet, at its place. On the canvas each one can be moved and its words changed. */
const put = (x, y, w, h, css, words = '', tag = 'div') => `<${tag} style="position: absolute; left: ${x}px; top: ${y}px; width: ${w}px; height: ${h}px; box-sizing: border-box; margin: 0; ${css}">${words}</${tag}>\n`;
const say = (size, line, colour, text, css = '') => `<span style="display: block; font-size: ${size}px; line-height: ${line}px; color: ${colour}; text-wrap: pretty; ${css}">${text}</span>`;
const title = (size, line, colour, text, css = '') => say(size, line, colour, text, `font-family: ${DISPLAY}; font-weight: 700; letter-spacing: -0.2px; ${css}`);
const ROW = 'display: flex; align-items: center;';

export function architecture(P) {
  const isNight = P.name === 'night';
  const PINK = P.accent;
  const icon = (name, size, colour) => kitIcon(name, size, colour, { w: 1.8 });
  const [bands, arrows, cards, labels] = [[], [], [], []];

  /** A straight line, with a head at its end. `what` says it to someone who cannot see it. */
  const line = (x1, y1, x2, y2, colour, what, { w = 3.6, dash = '', head = true } = {}) => {
    const isFlat = y1 === y2;
    const long = Math.abs(isFlat ? x2 - x1 : y2 - y1);
    const isBack = isFlat ? x2 < x1 : y2 < y1;
    const [from, to] = isBack ? [long, head ? 2 * w : 0] : [0, long - (head ? 2 * w : 0)];
    const [width, height] = isFlat ? [long, 8] : [8, long];
    const id = `dc-arrow-head-filled-${arrows.length + 1}`;
    arrows.push(`<svg ${what ? `role="img" aria-label="${what}"` : 'aria-hidden="true"'} width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" style="position: absolute; left: ${Math.min(x1, x2) - (isFlat ? 0 : 4)}px; top: ${Math.min(y1, y2) - (isFlat ? 4 : 0)}px; width: ${width}px; height: ${height}px; overflow: visible; fill: none; stroke: ${colour}; stroke-width: ${w}; stroke-linecap: round; stroke-linejoin: round${dash ? `; stroke-dasharray: ${dash}` : ''}">${head ? `<defs><marker id="${id}" orient="auto" markerWidth="5" markerHeight="5" refX="2" refY="2" overflow="visible"><path d="M0 0 L4 2 L0 4 Z" fill="${colour}" stroke="none" style="stroke: none; fill: ${colour}; fill: context-stroke"></path></marker></defs>` : ''}<path d="${isFlat ? `M ${from} 4 L ${to} 4` : `M 4 ${from} L 4 ${to}`}"${head ? ` marker-end="url(#${id})"` : ''}></path></svg>\n`);
  };
  const number = (n, colour) => `<span style="flex: none; display: inline-block; width: 28px; height: 28px; border-radius: 14px; background: ${colour}; color: ${isNight ? P.ground : '#FFFFFF'}; font-weight: 600; font-size: 16.5px; line-height: 28px; text-align: center">${n}</span>`;
  const STEP = `font-size: 17.5px; line-height: 23px; font-weight: 500; color: ${P.ink}`;
  const step = (x, y, w, n, colour, text) => labels.push(put(x, y, w, 28, `${ROW} gap: 9px; white-space: nowrap; ${STEP}`, `${number(n, colour)}<span>${text}</span>`));
  const stepOver = (y, n, colour, text) => labels.push(put(MIDDLE + 6, y, GAP - 12, 78, STEP, `${number(n, colour)}<span style="display: block; margin-top: 3px">${text}</span>`));

  // ---- Who, and with what ----------------------------------------------------------------------------
  const TOP = 146;
  const APP = 268;
  [['eye', 'Guest', 'looks and searches'], ['person', 'Member', 'shares updates'], ['calendar', 'Organizer', 'announces events'], ['shield', 'Staff', 'decides reports']].forEach(([sign, who, does], i) => {
    cards.push(put(LEFT, TOP + 8 + i * 57, 200, 46, `${ROW} gap: 11px`, `<span style="flex: none; width: 42px; height: 42px; border-radius: 21px; background: ${P.shell}; display: grid; place-items: center">${icon(sign, 23, P.sea)}</span><span>${say(17.5, 21, P.ink, who, 'font-weight: 600')}${say(16, 20, P.ink3, does, 'white-space: nowrap')}</span>`));
  });
  bands.push(put(APP, TOP, MIDDLE - APP, 240, `border: 2.5px solid ${P.sea}; border-radius: 28px; background: linear-gradient(${P.seaSoft} 56px, ${P.ground} 56px)`));
  cards.push(put(APP + 24, TOP + 2, 540, 54, `${ROW} gap: 12px`, `${icon('phone', 27, P.sea)}${title(23, 31, P.ink, 'One app for iPhone, Android and the web', 'white-space: nowrap')}`));
  labels.push(put(MIDDLE - 224, TOP + 17, 200, 26, `font-size: 16.5px; line-height: 26px; font-weight: 500; text-align: right; color: ${P.sea}`, 'React Native, TypeScript'));
  cards.push(put(APP + 24, TOP + 74, MIDDLE - APP - 48, 32, 'display: flex; justify-content: space-between', ['Home', 'Explore', 'Map', 'Place', 'Event', 'Post', 'Profile', 'Organizer', 'Staff']
    .map((name) => `<span style="padding: 0 13px; border-radius: 16px; background: ${P.shell}; font-size: 16.5px; line-height: 32px; font-weight: 500; color: ${P.ink}">${name}</span>`).join('')));
  [
    ['search', 'Search and ranking', 'Two languages, typos too. A position is used here and never sent.'],
    ['offline', 'Works offline', 'What was loaded stays readable. A draft stays on the device.'],
    ['globe', 'Two equal languages', 'Each sentence is there in English and in Arabic, or the build fails.'],
  ].forEach(([sign, what, how], i) => {
    cards.push(put(APP + 24 + i * 246, TOP + 124, 232, 96, 'display: flex; gap: 10px', `${icon(sign, 24, P.sea)}<span>${say(17.5, 24, P.ink, what, 'font-weight: 600; white-space: nowrap')}${say(16.5, 22, P.ink2, how, 'margin-top: 2px; text-wrap: balance')}</span>`));
  });
  cards.push(put(RIGHT, TOP, SIDE, 112, `border: 2px solid ${P.line}; border-radius: 28px; padding: 16px 20px; display: flex; gap: 12px`, `${icon('key', 27, P.ink2)}<span>${say(18.5, 25, P.ink, 'Firebase Authentication', 'font-weight: 600')}${say(16.5, 23, P.ink2, 'Email and password. Only a confirmed address may contribute.', 'margin-top: 2px')}</span>`));

  // ---- The backend -----------------------------------------------------------------------------------
  const BACK = 458;
  const TALL = 528;
  const [IN, INNER] = [LEFT + 25, MIDDLE - LEFT - 50];
  const CARD = (INNER - 28) / 3;
  bands.push(put(LEFT, BACK, MIDDLE - LEFT, TALL, `border: 3px solid ${PINK}; border-radius: 30px; background: ${P.ground}`));
  cards.push(put(IN, BACK + 18, 620, 38, '', title(26, 36, P.ink, 'Only the backend writes what others see')));
  labels.push(put(MIDDLE - 25 - 330, BACK + 26, 330, 26, `font-size: 16.5px; line-height: 26px; font-weight: 500; text-align: right; color: ${PINK}`, `Cloud Functions, Node 22: ${CALLS} calls, ${JOBS} jobs`));
  cards.push(put(IN, BACK + 69, INNER, 60, `border-radius: 22px; background: ${P.accentSoft}; padding: 0 20px; ${ROW} justify-content: space-between; font-size: 17px; font-weight: 500; color: ${P.ink}`, `<b style="${ROW} gap: 10px; font-weight: 600">${icon('shield', 26, PINK)}What a write has to pass</b>${['every field checked', 'account read fresh', 'hourly limits', 'one transaction']
    .map((what) => `<span style="${ROW} gap: 8px">${icon('check', 20, PINK)}${what}</span>`).join('')}`));
  [
    ['comment', 'Updates and comments', 'An edit names the version it began with, so two devices cannot undo each other.'],
    ['calendar', 'Events and organizers', 'Promoted events hold slots in one document, so two at once cannot pass the plan.'],
    ['photo', 'Photos', 'Every photo is drawn again from its pixels. Place, time and camera stay out.'],
    ['flag', 'Safety', 'Report, block, hide, ask for a second look. A log keeps who, which rule and why.'],
    ['person', 'Accounts', 'A role is read again on each call. People can export or delete all that is theirs.'],
    ['count', 'Numbers without names', 'Visits are counted from a fixed list. Crashes come without what people typed.'],
  ].forEach(([sign, what, how], i) => {
    cards.push(put(IN + (i % 3) * (CARD + 14), BACK + 143 + Math.floor(i / 3) * 142, CARD, 128, `border: 1.5px solid ${P.line}; border-radius: 22px; padding: 13px 15px`, `<b style="${ROW} gap: 9px; font-size: 18px; line-height: 25px; font-weight: 600; color: ${P.ink}">${icon(sign, 24, PINK)}${what}</b>${say(16.5, 23, P.ink2, how, 'margin-top: 4px; text-wrap: balance')}`));
  });
  cards.push(put(IN, BACK + 427, INNER, 76, `border-radius: 22px; background: ${P.karakSoft}; padding: 0 20px; ${ROW} gap: 14px`, `${icon('clock', 28, P.karak)}<span>${say(17, 24, P.ink, '<b style="font-weight: 600">By itself</b> it carries a new name into every copy, says when a saved event has moved, and closes what is over.')}${say(17, 24, P.ink, 'Each night at three it repairs copies, erases what was deleted a month ago and counts the open numbers.')}</span>`));

  // ---- The data: the mark of Tuhfa, large. A shell that holds two pearls ------------------------------
  const BIG = 162;
  const centre = RIGHT + SIDE / 2;
  const pearls = BACK + 96;
  const pearl = (x, colour, soft, sign, name, what) => cards.push(put(x, pearls, BIG, BIG, `border-radius: ${BIG / 2}px; border: 3px solid ${colour}; background: radial-gradient(circle at 34% 24%, ${isNight ? '#2B5C66' : P.ground} 0%, ${soft} 64%); text-align: center; padding-top: 20px`, `<span style="display: inline-block; height: 27px">${icon(sign, 27, colour)}</span>${title(18.5, 26, P.ink, name, 'margin-top: 2px')}${say(16, 20, P.ink2, what, 'margin-top: 2px')}`));
  bands.push(put(RIGHT, BACK, SIDE, TALL, `border-radius: 30px; background: linear-gradient(${P.seaSoft} 72px, ${P.shell} 72px)`));
  const low = BIG * 0.86;
  bands.push(`<svg aria-hidden="true" width="372" height="136" viewBox="0 0 372 136" style="position: absolute; left: ${centre - 186}px; top: ${Math.round(pearls + low - 9)}px"><path d="M9 9C14 75 94 124 186 124S358 75 363 9" fill="none" stroke="${PINK}" stroke-width="17" stroke-linecap="round"></path></svg>\n`);
  cards.push(put(RIGHT + 20, BACK, SIDE - 32, 72, `${ROW} gap: 12px`, `${icon('shield', 29, P.sea)}<span>${title(21, 28, P.ink, 'Firestore, behind its rules')}${say(16.5, 21, P.ink2, 'Anyone reads a copy. No app writes one.')}</span>`));
  pearl(centre - BIG - 5, P.sea, P.seaSoft, 'eye', 'Public copy', 'only what<br>all may see');
  pearl(centre + 5, P.ink3, P.ground, 'lock', 'Private source', 'updates, events<br>and places');
  cards.push(put(RIGHT + 16, BACK + 372, SIDE - 32, 52, 'text-align: center', say(18, 25, P.ink, '<b style="font-weight: 600">One transaction writes both</b><br>and a receipt, or nothing at all.')));
  line(RIGHT + 22, BACK + 435, RIGHT + SIDE - 22, BACK + 435, P.line, '', { w: 2, head: false });
  cards.push(put(RIGHT + 22, BACK + 444, SIDE - 36, 70, '', say(16, 22.5, P.ink2, 'Photos, in Cloud Storage, live as long as their public copy. Accounts, inbox, reports and the log of decisions are private too.')));

  // ---- How things move ------------------------------------------------------------------------------
  const reads = centre - 5 - BIG / 2;
  const turn = TOP + 192;
  line(242, TOP + 120, APP - 1, TOP + 120, P.ink3, 'People use the app', { w: 2.4 });
  line(MIDDLE, TOP + 40, RIGHT - 1, TOP + 40, P.ink3, '1. The app signs in with Firebase Authentication', { w: 2.6 });
  line(RIGHT, TOP + 74, MIDDLE + 1, TOP + 74, P.ink3, 'Firebase Authentication answers the app', { w: 2.6 });
  line(330, TOP + 240, 330, BACK - 1, PINK, '2. The app calls a function');
  line(MIDDLE, BACK + 264, RIGHT - 1, BACK + 264, PINK, '3. The backend writes the private source and the public copy at once');
  line(reads, pearls, reads, BACK + 72, P.sea, '', { head: false });
  line(reads, BACK, reads, turn, P.sea, '', { head: false });
  line(reads, turn, MIDDLE + 1, turn, P.sea, '4. The public copy arrives live in every open app');
  line(MIDDLE, BACK + 462, RIGHT - 1, BACK + 462, P.karak, '5. At night the backend repairs copies', { dash: '1 9' });
  step(MIDDLE + 10, TOP + 4, 120, 1, P.ink3, 'signs in');
  step(352, TOP + 262, 530, 2, PINK, 'calls a function. What creates something carries a request id');
  stepOver(BACK + 178, 3, PINK, 'writes twice,<br>at once');
  step(MIDDLE + 20, TOP + 154, 260, 4, P.sea, 'live, on every open phone');
  stepOver(BACK + 376, 5, P.karak, 'repairs copies<br>at night');

  // ---- One promise, step by step ---------------------------------------------------------------------
  const LOW = BACK + TALL + 32;
  const SMALL = 312;
  const [phone, server, store] = [132, 388, 622];
  bands.push(put(LEFT, LOW, 666, SMALL, `border-radius: 30px; background: ${P.shell}`));
  cards.push(put(LEFT + 22, LOW + 17, 600, 30, '', title(22, 30, P.ink, 'A lost answer does not publish twice')));
  for (const x of [phone, server, store]) line(x, LOW + 92, x, LOW + SMALL - 16, P.line, '', { w: 2.4, head: false });
  for (const [x, who, colour, soft] of [[phone, 'Phone', P.sea, P.seaSoft], [server, 'Function', PINK, P.accentSoft], [store, 'Firestore', P.ink3, P.ground]]) {
    cards.push(put(x - 58, LOW + 60, 116, 32, `border-radius: 16px; border: 2px solid ${colour}; background: ${soft}; text-align: center; font-size: 17px; line-height: 27px; font-weight: 600; color: ${P.ink}`, who));
  }
  const tell = (y, from, to, text, colour, { dash, stop, tone = P.ink } = {}) => {
    const side = from < to ? 1 : -1;
    line(from + 4 * side, LOW + y, stop ?? to - 4 * side, LOW + y, colour, text, { w: 2.8, dash, head: !stop });
    labels.push(put(Math.min(from, to) + 6, LOW + y - 27, Math.abs(to - from) - 12, 23, `text-align: center; font-size: 16.5px; line-height: 23px; color: ${tone}; white-space: nowrap`, text));
  };
  tell(130, phone, server, 'publish, with id K7qP', PINK);
  tell(152, server, store, 'source, copy, receipt', PINK);
  tell(188, server, phone, 'the answer gets lost', P.ink3, { dash: '7 7', stop: 274, tone: P.ink2 });
  tell(228, phone, server, 'the same again, id K7qP', PINK);
  tell(250, store, server, 'there is a receipt', P.sea);
  tell(284, server, phone, 'here is the first answer', P.sea);
  labels.push(put(246, LOW + 176, 24, 24, '', kitIcon('close', 24, P.danger, { w: 3 })));

  const CHECKS = LEFT + 666 + 20;
  bands.push(put(CHECKS, LOW, RIGHT - 20 - CHECKS, SMALL, `border-radius: 30px; background: ${P.sidraSoft}`));
  cards.push(put(CHECKS + 20, LOW + 17, 380, 30, '', title(22, 30, P.ink, 'What holds it up')));
  let y = LOW + 59;
  for (const [what, rows] of [
    ['Rules and functions in the Firebase emulators', 1],
    ['Both phone apps on a stand-in for a phone, and on simulated phones', 2],
    ['Whole journeys in Chrome, in both languages', 1],
    ['Automatic WCAG 2.2 AA checks, day and night', 1],
    [`Search for ${NAMES.toLocaleString('en')} real names, against limits`, 1],
    [`${BREAKS.length} promises broken on purpose, one by one: each time a test has to notice`, 2],
  ]) {
    cards.push(put(CHECKS + 20, y, 390, rows * 22, 'display: flex; gap: 10px', `${icon('check', 22, P.sidra)}${say(16.5, 22, P.ink, what)}`));
    y += rows * 22 + 10;
  }

  bands.push(put(RIGHT, LOW, SIDE, SMALL, `border-radius: 30px; border: 2.5px solid ${P.sea}; background: ${P.ground}`));
  cards.push(put(RIGHT + 22, LOW + 17, SIDE - 44, 60, '', title(22, 30, P.ink, 'The demo is all of this in one browser tab')));
  cards.push(put(RIGHT + 22, LOW + 90, SIDE - 40, 162, '', `${say(16.5, 23, P.ink2, 'The same app and the same functions, on a small Firestore in memory. Nothing leaves the tab.')}${say(16.5, 23, P.ink2, 'A test fills the small one and the real emulator with the same town, and compares every document.', 'margin-top: 12px')}`));
  labels.push(put(RIGHT + 22, LOW + 257, SIDE - 44, 26, `font-size: 17px; line-height: 26px; font-weight: 600; color: ${P.sea}`, DEMO));

  // ---- The sheet ------------------------------------------------------------------------------------
  const legend = [[PINK, 'writes'], [P.sea, 'reads'], [P.karak, 'runs by itself'], [P.sidra, 'is checked']]
    .map(([colour, what]) => `<span style="${ROW} gap: 8px"><i style="width: 14px; height: 14px; border-radius: 7px; background: ${colour}"></i>${what}</span>`).join('');
  cards.unshift(
    put(LEFT, 36, 74, 62, '', mark(74, PINK)),
    put(LEFT + 96, 22, 600, 52, `font-family: ${DISPLAY}; font-weight: 700; font-size: 43px; line-height: 52px; letter-spacing: -0.8px`, 'How Tuhfa is built', 'h1'),
    put(LEFT + 96, 77, 960, 28, `font-size: 19.5px; line-height: 28px; color: ${P.ink2}`, 'Everything people publish exists twice: a private source, and a public copy that anyone may read.', 'p'),
    put(RIGHT, 44, SIDE, 48, `border-radius: 24px; background: ${P.karakSoft}; color: ${P.karak}; ${ROW} justify-content: center; font-size: 17.5px; font-weight: 500`, 'Runs whole on one computer, without keys'),
  );
  const NOTE = `font-size: 16.5px; line-height: 24px; color: ${P.ink3}`;
  labels.push(put(LEFT, LOW + SMALL + 16, 520, 24, `${ROW} gap: 24px; ${NOTE}`, legend));
  labels.push(put(W - LEFT - 560, LOW + SMALL + 16, 560, 24, `text-align: right; ${NOTE}`, 'There is no server in production yet. The region is set to Doha.', 'p'));
  return [...bands, ...arrows, ...cards, ...labels].join('');
}

const boards = { Main: DAY, Night: NIGHT };
const draw = (name, P) => board({ title: `How Tuhfa is built, by ${P.name}`, P, w: W, h: H, body: architecture(P) });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf('--canvas');
  if (at > 0) {
    fs.mkdirSync(process.argv[at + 1], { recursive: true });
    for (const [name, P] of Object.entries(boards)) fs.writeFileSync(path.join(process.argv[at + 1], `${name}.dc.html`), draw(name, P));
  } else {
    const { default: playwright } = await import('playwright-core');
    const sharp = createRequire(path.join(root, 'functions/package.json'))('sharp');
    const browser = await playwright.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] } : { channel: 'chrome' });
    const face = (family, weight, file) => `@font-face { font-family: '${family}'; font-weight: ${weight}; src: url(${pathToFileURL(path.join(root, 'mobile/assets/native/fonts', file)).href}); }`;
    const faces = [face('Kufam', 700, 'Kufam-Bold.ttf'), face('IBM Plex Sans Arabic', 400, 'IBMPlexSansArabic-Regular.ttf'), face('IBM Plex Sans Arabic', 500, 'IBMPlexSansArabic-Medium.ttf'), face('IBM Plex Sans Arabic', 600, 'IBMPlexSansArabic-SemiBold.ttf')].join('');
    for (const [name, P] of Object.entries(boards)) {
      const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
      const file = path.join(root, 'docs', `${name}.tmp.html`);
      fs.writeFileSync(file, draw(name, P).replace(/<link [^>]*>/, `<style>${faces}</style>`).replace(/<script src[^>]*><\/script>/, ''));
      await page.goto(pathToFileURL(file).href);
      await page.evaluate(() => document.fonts.ready);
      const picture = await page.screenshot();
      await sharp(picture).png({ palette: true, quality: 95, effort: 10 }).toFile(path.join(root, 'docs', P === DAY ? 'architecture.png' : 'architecture-night.png'));
      fs.rmSync(file);
      await page.close();
    }
    await browser.close();
  }
}
