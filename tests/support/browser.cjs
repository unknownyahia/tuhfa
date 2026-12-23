/**
 * A visitor in a real Chrome, using the built website against the emulators. Things are found the
 * way a screen reader finds them, by role and name, so a button without a name fails a journey.
 */
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { chromium } = require('playwright-core');

const { seed } = require('../../scripts/seed-local.cjs');
const { FOLDER, serve } = require('./site.cjs');

const PORT = 3100;
const SITE = `http://127.0.0.1:${PORT}`;
const PASSWORD = 'local-only';
const PATIENCE_MS = 12_000;
const SIGN_IN = {
  en: { email: 'Email', password: 'Password', send: 'Sign in' },
  ar: { email: 'البريد الإلكتروني', password: 'كلمة المرور', send: 'تسجيل الدخول' },
};
/** Where a failed journey leaves a picture of every page it had open. Not committed. */
const PICTURES = path.join(__dirname, '..', 'web', 'failures');

let browser = null;
let server = null;
const open = new Set();

let site = SITE;

/** Once per file: sample data, the website and a browser. The demo brings its own data and lives in a folder. */
async function start({ isDemo = false } = {}) {
  if (isDemo) {
    site += FOLDER;
  } else {
    await seed({ log: () => undefined });
  }
  server = await serve(PORT, { likePages: isDemo });
  browser = await chromium.launch(
    // CHROME_PATH is for computers that keep Chrome somewhere unusual.
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] } : { channel: 'chrome' }
  );
}

async function stop() {
  await browser?.close();
  await new Promise((resolve) => (server ? server.close(resolve) : resolve()));
}

/** A test that shows what the pages looked like when it fails. One that hangs fails after three minutes. */
function journey(name, run) {
  test(name, { timeout: 180_000 }, async () => {
    try {
      await run();
    } catch (error) {
      fs.mkdirSync(PICTURES, { recursive: true });
      let number = 0;
      for (const { page } of open) {
        number += 1;
        await page.screenshot({ path: path.join(PICTURES, `${name.replace(/\W+/g, '-')}-${number}.png`), fullPage: true }).catch(() => undefined);
      }
      throw error;
    } finally {
      for (const { context } of open) await context.close();
      open.clear();
    }
  });
}

/** What the browser says when a page is broken. Refused requests are part of some journeys. */
function watch(page, problems, expected) {
  const keep = (text) => {
    if (!expected.some((pattern) => pattern.test(text))) {
      problems.push(text);
    }
  };
  page.on('console', (message) => message.type() === 'error' && keep(message.text()));
  page.on('pageerror', (error) => keep(`${error.name}: ${error.message}`));
}

/**
 * One person with their own browser profile. `expected` lists error messages that belong to the
 * journey, such as a refused request. Anything else makes `leave()` fail.
 */
async function visitor({ language = 'en', width = 390, height = 844, night = false, expected = [], ...options } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    colorScheme: night ? 'dark' : 'light',
    locale: language === 'ar' ? 'ar-QA' : 'en-GB',
    timezoneId: 'Asia/Qatar',
    ...options,
  });
  context.setDefaultTimeout(PATIENCE_MS);
  const page = await context.newPage();
  const problems = [];
  watch(page, problems, expected);

  const person = {
    context,
    page,
    go: (path) => page.goto(`${site}${path}`, { waitUntil: 'load' }),
    button: (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).filter({ visible: true }).first(),
    link: (name) => page.getByRole('link', { name, exact: typeof name === 'string' }).filter({ visible: true }).first(),
    field: (name) => page.getByRole('textbox', { name, exact: typeof name === 'string' }).filter({ visible: true }).first(),
    radio: (name) => page.getByRole('radio', { name, exact: true }).filter({ visible: true }).first(),
    /** Until nothing on the page has changed for half a second. Lists that arrive late count too. */
    settled: () =>
      page.evaluate(
        () =>
          new Promise((resolve) => {
            const done = () => {
              watcher.disconnect();
              resolve();
            };
            let still = setTimeout(done, 500);
            const watcher = new MutationObserver(() => {
              clearTimeout(still);
              still = setTimeout(done, 500);
            });
            watcher.observe(document.body, { subtree: true, childList: true, characterData: true });
            setTimeout(done, 8000);
          })
      ),
    see: (text) => page.getByText(text).filter({ visible: true }).first().waitFor(),
    notSee: async (text) => {
      const count = await page.getByText(text).filter({ visible: true }).count();
      if (count > 0) throw new Error(`"${text}" should not be on the page.`);
    },
    path: () => new URL(page.url()).pathname,
    signIn: async (email, password = PASSWORD) => {
      const words = SIGN_IN[language];
      await person.go('/sign-in');
      await person.field(words.email).fill(email);
      await page.getByLabel(words.password, { exact: true }).fill(password);
      await person.button(words.send).click();
      await page.waitForURL((url) => url.pathname !== '/sign-in');
    },
    leave: async () => {
      open.delete(person);
      await context.close();
      if (problems.length > 0) {
        throw new Error(`The page reported problems:\n${[...new Set(problems)].join('\n')}`);
      }
    },
  };
  open.add(person);
  return person;
}

module.exports = { PASSWORD, SITE, journey, start, stop, visitor };
