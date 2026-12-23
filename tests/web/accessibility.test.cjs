/**
 * Every page, checked by axe against WCAG 2.2 A and AA: both languages, phone and wide window,
 * day and night. Also what axe cannot see: words that something else covers, text boxes in the colour
 * of what is behind them, and the contrast of words that lie on a picture.
 *
 * Passing means no known mistake. It does not replace trying the app with VoiceOver and TalkBack.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { after, before } = require('node:test');

const { clearFirestore, db } = require('../support/emulator.cjs');
const { journey, start, stop, visitor } = require('../support/browser.cjs');
const { measure } = require('../support/contrast.cjs');
const { findCovered } = require('../support/covered.cjs');

const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const LEVELS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const LOOKS = [
  { language: 'en', width: 390, height: 844, night: false },
  { language: 'ar', width: 390, height: 844, night: true },
  { language: 'ar', width: 1280, height: 900, night: false },
  { language: 'en', width: 1280, height: 900, night: true },
];
const ARRIVES_LATER = {
  '/organizer': [/Harbor Night Market|سوق الميناء الليلي/],
  '/profile': [/commented on|علّق|We hid your update|أخفينا تحديثك/],
  '/staff': [/Asks for a second look|طلب مراجعة ثانية/, /What we decided|قراراتنا/, /^\d+ visits$|زيارة$/],
};
const paths = {};

before(async () => {
  await start();
  for (const doc of (await db.collection('discoverableItems').get()).docs) {
    paths[doc.get('title')] = `/${doc.get('kind')}s/${doc.get('itemId')}`;
  }
});
after(stop);

/** Returns what is wrong, one line for each element. */
async function check(person, where) {
  await person.page.waitForFunction(() => !document.querySelector('[role=progressbar]'));
  await person.settled();
  await person.page.evaluate(AXE);
  const { violations } = await person.page.evaluate((levels) => {
    // Pins lie where the places are. WCAG 2.5.8 leaves that out, and the list beside the map has them all.
    window.axe.configure({ rules: [{ id: 'target-size', selector: '*:not(.leaflet-marker-icon)' }] });
    return window.axe.run(document, { runOnly: { type: 'tag', values: levels } });
  }, LEVELS);
  const broken = violations.flatMap(({ id, help, nodes }) => nodes.map((node) => `${id} (${help}) at ${node.target.join(' ')} ${node.html.slice(0, 160)}`));
  return [...broken, ...(await findCovered(person.page))].map((problem) => `${where}: ${problem}`);
}

const nameOf = ({ language, width, night }) => `${language}, ${width} px, ${night ? 'night' : 'day'}`;

for (const look of LOOKS) {
  journey(`pages for everyone: ${nameOf(look)}`, async () => {
    const guest = await visitor(look);
    const found = [];
    for (const path of [
      '/', '/home', '/explore', '/explore?view=map', '/explore?text=zzzz', paths['Quiet Page Cafe'], paths['Harbor Night Market'],
      paths['Plenty of seats right now'], '/post', '/profile', '/help', '/how-it-works', '/sign-in', '/register', '/no/such/page',
      '/legal/terms.html', '/legal/privacy.html', '/legal/delete-account.html',
    ]) {
      await guest.go(path);
      found.push(...(await check(guest, path)));
    }
    assert.deepEqual(found, []);
  });

  journey(`pages for members, organizers and staff: ${nameOf(look)}`, async () => {
    const found = [];
    for (const [email, pages] of [
      ['member@example.test', ['/home', '/post', '/profile', '/settings', '/settings/details', '/settings/blocked', '/settings/delete', paths['Plenty of seats right now']]],
      ['guide@example.test', ['/profile']],
      ['organizer@example.test', ['/organizer']],
      ['admin@example.test', ['/staff']],
    ]) {
      const person = await visitor(look);
      await person.signIn(email);
      for (const path of pages) {
        await person.go(path);
        // These arrive a moment after the page. Without them the check would pass on half of it.
        await Promise.all((ARRIVES_LATER[path] ?? []).map(person.see));
        found.push(...(await check(person, path)));
      }
    }
    assert.deepEqual(found, []);
  });
}

journey('sheets, questions and a chosen pin', async () => {
  const found = [];
  const guest = await visitor();
  await guest.go('/explore');
  await guest.button(/^Where\?/).click();
  await guest.radio('Lusail').waitFor();
  found.push(...(await check(guest, 'the area sheet')));
  await guest.page.keyboard.press('Escape');
  await guest.go('/explore?view=map');
  await guest.page.locator('.leaflet-marker-icon').filter({ hasText: 'Quiet Page Cafe' }).press('Enter');
  await guest.link(/Quiet Page Cafe/).waitFor();
  found.push(...(await check(guest, 'a chosen pin')));

  const member = await visitor();
  await member.signIn('member@example.test');
  await member.go(paths['Lovely breeze on the loop']);
  await member.button('Report or block').click();
  await member.radio('Spam').waitFor();
  found.push(...(await check(member, 'the report sheet')));
  await member.go(paths['Plenty of seats right now']);
  await member.button('Edit').click();
  await member.button('Save').click({ trial: true });
  found.push(...(await check(member, 'the edit sheet')));
  await member.page.keyboard.press('Escape');
  await member.button('Delete').click();
  await member.see('Delete this update?');
  found.push(...(await check(member, 'the question before deleting')));

  const author = await visitor();
  await author.signIn('guide@example.test');
  await author.go('/profile');
  await author.button(/We hid your update/).click();
  await author.see(/You asked for a second look on/);
  found.push(...(await check(author, 'why something was hidden')));
  const staff = await visitor();
  await staff.signIn('moderator@example.test');
  await staff.go('/staff');
  await staff.button(/Asks for a second look/).click();
  await staff.button('Keep it hidden').waitFor();
  found.push(...(await check(staff, 'a second look')));
  await staff.page.keyboard.press('Escape');
  await staff.button(/^Undo/).click();
  await staff.button('Put it back').waitFor();
  found.push(...(await check(staff, 'taking a decision back')));
  assert.deepEqual(found, []);
});

/** The home page follows the light outside, so each of the four pictures is measured. */
const HOURS = { dawn: '2026-12-23T03:20:00Z', day: '2026-12-23T09:00:00Z', dusk: '2026-12-23T13:55:00Z', night: '2026-12-23T18:00:00Z' };

journey('words and signs on pictures can be read in every light', async () => {
  const low = [];
  for (const language of ['en', 'ar']) {
    for (const width of [360, 390, 768, 1280]) {
      const person = await visitor({ language, width, height: width < 700 ? 800 : 900 });
      for (const [path, hours] of [['/', ['dusk']], ['/home', Object.keys(HOURS)], ['/sign-in', ['day', 'night']], ['/register', ['dawn', 'day']]]) {
        for (const hour of hours) {
          await person.page.clock.setFixedTime(new Date(HOURS[hour]));
          await person.go(path);
          low.push(...(await measure(person.page)).map((found) => `${path} ${language} ${width}px ${hour}: ${found}`));
        }
      }
    }
  }
  assert.deepEqual(low, []);
});

/** Last, because it changes the sample data. As long as the limits allow, and one text without a space. */
journey('the longest names and texts fit on a small phone', async () => {
  const long = {
    title: 'The Winding Garden Promenade of the Northern Waterfront and all its Quiet Cafes.',
    titleAr: 'ممشى الحديقة المتعرج على الواجهة البحرية الشمالية وكل ما فيه من المقاهي الهادئة',
    body: 'https://example.com/without-any-space/'.repeat(8).slice(0, 280),
    authorName: 'Abdulrahmanalkhulaifialmahmoud',
    organizerName: 'The Cultural Society of the Eastern Seaside and its Friends',
  };
  const titles = ['Quiet Page Cafe', 'Harbor Night Market', 'Plenty of seats right now'];
  const chosen = await db.collection('discoverableItems').where('title', 'in', titles).get();
  assert.equal(chosen.size, titles.length);
  for (const doc of chosen.docs) {
    await doc.ref.update({ ...long, bodyAr: long.titleAr.repeat(5) });
  }
  const found = [];
  for (const language of ['en', 'ar']) {
    const guest = await visitor({ language, width: 320, height: 640 });
    for (const path of ['/home', '/explore', '/explore?view=map', ...titles.map((title) => paths[title])]) {
      await guest.go(path);
      found.push(...(await check(guest, path)));
    }
  }
  assert.deepEqual(found, []);
});

journey('a new server, before anything is published, says so', async () => {
  await clearFirestore();
  const guest = await visitor();
  const found = [];
  await db.doc('config/public').set({ oldestRelease: '9.0.0' });
  await guest.go('/home');
  await guest.see('A newer Tuhfa is ready');
  found.push(...(await check(guest, 'a version that is too old')));
  await db.doc('config/public').delete();
  for (const path of ['/', '/home', '/explore']) {
    await guest.go(path);
    if (path !== '/') await guest.see('Nothing here yet');
    found.push(...(await check(guest, path)));
  }
  assert.deepEqual(found, []);
});
