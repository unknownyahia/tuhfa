/**
 * Writes the boards of the design canvas into design/canvas/out. The newer ones take their words, points
 * and goals from the app.
 *
 *   node design/canvas/make.mjs              for the canvas
 *   node design/canvas/make.mjs --here       to open in a browser on this computer
 *   node design/canvas/make.mjs --measure    first measures the long boards with Chrome, after words changed
 *
 * The canvas belongs to Claude Design. To bring changes there, ask Claude to read what is on it now, and
 * then to put the changed files of out/ into its project/ folder.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { DAY, NIGHT } from './kit.mjs';
import openBoards from './open.mjs';
import * as phone from './phone.mjs';
import styleBoards from './style.mjs';
import * as web from './web.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, 'out');
const HEIGHTS = path.join(here, 'heights.json');

// ---- The boards ------------------------------------------------------------------------------------
function drawBoards(heights) {
  /** The same screens in one language and one light. */
  const phones = (P, l, s, bay, dawn) => ({
    [`Main${s}`]: phone.home(P, l, s, bay),
    [`Explore${s}`]: phone.explore(P, l, s),
    [`Map${s}`]: phone.map(P, l, s),
    [`Place${s}`]: phone.place(P, l, s),
    [`Event${s}`]: phone.event(P, l, s),
    [`Update${s}`]: phone.update(P, l, s),
    [`Post${s}`]: phone.post(P, l, s),
    [`Profile${s}`]: phone.profile(P, l, s),
    [`SignIn${s}`]: phone.signIn(P, l, s, dawn),
    [`Settings${s}`]: phone.settings(P, l, s),
    [`Organizer${s}`]: phone.organizer(P, l, s),
  });
  const whole = (l, s) => ({
    [`HomeWhole${s}`]: phone.homeWhole(DAY, l, s, 'dusk', heights[`HomeWhole${s}`]),
    [`PlaceWhole${s}`]: phone.placeWhole(DAY, l, s, heights[`PlaceWhole${s}`]),
    [`Landing${s}`]: web.landing(DAY, l, s, heights[`Landing${s}`]),
    [`WebHome${s}`]: web.webHome(DAY, l, s, heights[`WebHome${s}`]),
    [`WebExplore${s}`]: web.webExplore(DAY, l, s),
    [`WebPlace${s}`]: web.webPlace(DAY, l, s, heights[`WebPlace${s}`]),
  });
  return {
    ...phones(DAY, 'en', '', 'dusk', 'dawn'),
    ...phones(DAY, 'ar', 'Ar', 'dusk', 'dawn'),
    ...phones(NIGHT, 'en', 'Night', 'night', 'night'),
    ...whole('en', ''),
    ...whole('ar', 'Ar'),
    Staff: web.staff(DAY, 'en', '', heights.Staff),
    ...openBoards(heights, { DAY, bar: web.bar, wrap: web.wrap }),
    ...styleBoards(heights),
  };
}

// ---- Where each one lies -----------------------------------------------------------------------------
const PHONES = {
  Main: ['Home', 'الرئيسية'],
  Explore: ['Explore, list', 'الاستكشاف، قائمة'],
  Map: ['Explore, map', 'الاستكشاف، خريطة'],
  Place: ['Place', 'المكان'],
  Event: ['Event', 'الفعالية'],
  Update: ['Update', 'التحديث'],
  Post: ['Post', 'نشر'],
  Profile: ['Profile', 'الحساب'],
  SignIn: ['Sign in', 'تسجيل الدخول'],
  Settings: ['Account and privacy', 'الحساب والخصوصية'],
  Organizer: ['Organizer', 'المنظم'],
};
const WHOLE = { HomeWhole: ['Home, the whole page', 'الرئيسية، الصفحة كاملة'], PlaceWhole: ['Place, the whole page', 'المكان، الصفحة كاملة'] };
const WEB = { Landing: ['Landing page', 'الصفحة الأولى'], WebHome: ['Home', 'الرئيسية'], WebExplore: ['Explore', 'الاستكشاف'], WebPlace: ['Place', 'المكان'] };
const OPEN = {
  SecondTry: ['Nothing found, so it tried again', 'لا نتائج، فحاول مرة أخرى'],
  WhyOrder: ['Why this order?', 'لماذا هذا الترتيب؟'],
  Decided: ['What we decided, told', 'قراراتنا تصل إلى أصحابها'],
  WhyHidden: ['Why we hid it', 'لماذا أخفيناه'],
  HowItWorks: ['How it works', 'كيف يعمل التطبيق'],
};
const STATES = {
  StateLoading: 'Loading',
  StateOffline: 'Offline',
  StateEmpty: 'Nothing saved yet',
  StateGone: 'Not available',
  Register: 'Create an account',
  StateVerify: 'Confirm your email',
  StatePublished: 'Published',
  StateReport: 'Report',
  StateCancelled: 'Cancelled event',
  StateDelete: 'Delete my account',
};
const STYLE = [
  ['StyleMark', 'The mark', 0, 0, 800],
  ['StyleColour', 'Colour', 1280, 0, 810],
  ['StyleType', 'Type', 2560, 0, 850],
  ['StyleIcons', 'Icons', 0, 980, 770],
  ['StyleParts', 'Parts', 1280, 980, 1210],
  ['StylePictures', 'Pictures', 2560, 980, 1800],
];

function layOut(heights) {
  const boards = {};
  const notes = {};
  const put = (file, page, title, x, y, w, h, more = {}) => {
    boards[`${file}.dc.html`] = { x, y, w, h, title, page, ...more };
  };
  const heading = (id, page, x, y, text, maxW) => {
    notes[id] = { x, y, text, kind: 'title1', maxW, page };
  };
  const phoneAt = (file, page, title, x, y, h = 844) => put(file, page, title, x, y, 390, h, { is_interactive: true, radius: 40 });
  const wide = { expand: 'fill' };

  for (const [s, page, k, all, long] of [
    ['', 'app', 0, 'Phone, in English', 'The two longest pages, unrolled'],
    ['Ar', 'arabic', 1, 'الهاتف، بالعربية', 'أطول صفحتين كاملتين'],
    ['Night', 'night', 0, 'Phone, after sunset', null],
  ]) {
    Object.entries(PHONES).forEach(([file, titles], i) => phoneAt(file + s, page, titles[k], i * 470, 0));
    heading(`t-${page}`, page, 0, -300, all, 5090);
    if (long) {
      Object.entries(WHOLE).forEach(([file, titles], i) => phoneAt(file + s, page, titles[k], i * 470, 1330, heights[file + s]));
      heading(`t-${page}-whole`, page, 0, 1050, long, 1600);
    }
  }
  for (const [s, k, y] of [['', 0, 0], ['Ar', 1, 4760]]) {
    Object.entries(WEB).forEach(([file, titles], i) => put(file + s, 'web', titles[k], i * 1520, y, 1440, heights[file + s] ?? 960, { ...wide, is_interactive: true }));
  }
  put('Staff', 'web', 'Staff, open reports', 6080, 0, 1440, heights.Staff, wide);
  put('StaffNumbers', 'web', 'Staff, decisions and goals', 7600, 0, 1440, heights.StaffNumbers, wide);
  heading('t-web', 'web', 0, -300, 'Web, in English', 9040);
  heading('t-web-ar', 'web', 0, 4460, 'الموقع بالعربية', 6000);
  for (const [s, k, x] of [['', 0, 0], ['Ar', 1, 2620]]) {
    Object.entries(OPEN).forEach(([file, titles], i) => phoneAt(file + s, 'open', titles[k], x + i * 470, 0, heights[file + s]));
  }
  heading('t-open', 'open', 0, -300, 'Being open about it', 2270);
  heading('t-open-ar', 'open', 2620, -300, 'بكل وضوح', 2270);
  Object.entries(STATES).forEach(([file, title], i) => phoneAt(file, 'states', title, i * 470, 0));
  heading('t-states', 'states', 0, -300, 'When things go differently', 4620);
  STYLE.forEach(([file, title, x, y, h]) => put(file, 'style', title, x, y, 1200, h));
  heading('t-style', 'style', 0, -300, 'Style guide', 3760);

  const pages = { app: 'Phone', arabic: 'الهاتف', night: 'Night', web: 'Web', open: 'Being open', states: 'States', style: 'Style guide' };
  return {
    v: 3,
    createdOnFiles: { v: 1, at: '2026-12-22T16:39:32Z' },
    title: 'Tuhfa app design',
    launch: { view: 'canvas' },
    designSystems: [],
    pages: Object.entries(pages).map(([id, name]) => ({ id, name })),
    boards,
    order: Object.keys(boards),
    notes,
  };
}

// ---- Writing them ------------------------------------------------------------------------------------
function write(heights) {
  const boards = drawBoards(heights);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  for (const [name, html] of Object.entries(boards)) {
    fs.writeFileSync(path.join(out, `${name}.dc.html`), html);
  }
  const canvas = layOut(heights);
  const missing = canvas.order.filter((file) => !fs.existsSync(path.join(out, file)));
  const lost = Object.keys(boards).filter((name) => !canvas.boards[`${name}.dc.html`]);
  if (missing.length + lost.length > 0) {
    throw new Error(`Drawn and laid out are not the same: ${[...missing, ...lost].join(', ')}`);
  }
  fs.writeFileSync(path.join(out, 'canvas.json'), JSON.stringify(canvas, null, 1));
  return canvas;
}

/** How tall the pages are that show everything from top to bottom. */
async function measure(canvas, heights) {
  const { default: playwright } = await import('playwright-core');
  const browser = await playwright.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] } : { channel: 'chrome' });
  const measured = {};
  for (const name of Object.keys(heights)) {
    const page = await browser.newPage({ viewport: { width: canvas.boards[`${name}.dc.html`].w, height: 900 } });
    await page.goto(pathToFileURL(path.join(out, `${name}.dc.html`)).href);
    await page.evaluate(() => document.fonts.ready);
    measured[name] = await page.evaluate(() => {
      const root = document.querySelector('x-dc > div');
      Object.assign(root.style, { height: 'auto', minHeight: '0', overflow: 'visible' });
      return Math.ceil(root.getBoundingClientRect().height);
    });
    await page.close();
  }
  await browser.close();
  return measured;
}

let heights = JSON.parse(fs.readFileSync(HEIGHTS, 'utf8'));
let canvas = write(heights);
if (process.argv.includes('--measure')) {
  heights = await measure(canvas, heights);
  fs.writeFileSync(HEIGHTS, `${JSON.stringify(heights, null, 2)}\n`);
  canvas = write(heights);
}
console.log(`${canvas.order.length} boards on ${canvas.pages.length} pages in design/canvas/out`);
