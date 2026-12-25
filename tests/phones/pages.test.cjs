/**
 * The app that goes onto iPhones and Android phones, with the local backend, on a stand-in for a phone. The website's
 * tests cannot say anything about it: it is packed by another program, uses files of its own, and runs on React Native
 * instead of a browser. This finds an app that does not start, a page that breaks and a call to the wrong place.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { before, test } = require('node:test');
const sharp = require('../../functions/node_modules/sharp');
const { seed } = require('../../scripts/seed-local.cjs');
const { db, eventually } = require('../support/emulator.cjs');
const { KEYBOARD, pack, start } = require('../support/standIn.cjs');

const PHONES = { ios: 'iPhone', android: 'Android' };
const code = {};

before(async () => {
  await seed({ log: () => undefined });
  for (const platform of Object.keys(PHONES)) {
    code[platform] = pack(platform);
  }
});

/** Each page, and words that are nowhere else, in English and in Arabic. */
const FOR_EVERYONE = [
  ['explore', /^\d+ results$/, /^\d+ نتيجة$/],
  ['explore?text=zzzz', 'Nothing matches that yet', 'لا نتائج مطابقة بعد'],
  ['explore?view=map', 'List', 'القائمة'],
  ['places/sample-quiet-page', 'Long tables, soft light and plenty of sockets.', 'طاولات طويلة وإضاءة هادئة ومقابس كثيرة.'],
  ['post', 'Sign in to share an update', 'سجّل الدخول لمشاركة تحديث'],
  ['profile', 'Keep the good ones', 'احتفظ بما يعجبك'],
  ['settings', 'Account and privacy', 'الحساب والخصوصية'],
  ['help', 'Help and terms', 'المساعدة والشروط'],
  ['how-it-works', 'Where it all comes from', 'من أين يأتي كل هذا'],
  ['sign-in', 'Welcome back', 'مرحبًا بعودتك'],
  ['register', 'I already have one', 'لدي حساب بالفعل'],
  ['no/such/page', 'This is not available', 'هذا غير متاح'],
];
const BEHIND_A_SIGN_IN = [
  ['member@example.test', [['settings/details', 'Your details'], ['settings/blocked', 'You have not blocked anyone.'], ['settings/delete', 'Delete my account']]],
  ['organizer@example.test', [['organizer', 'Harbor Night Market']]],
  ['admin@example.test', [['staff', 'What we decided']]],
];

const HOME = { en: /^Where to/, ar: /^إلى أين/ };

/** The app, just opened. At the end of the test it is closed, and the test fails if it had crashed on the way. */
async function open(t, platform, language = 'en', about = {}) {
  const phone = start({ code: code[platform], platform, stored: { 'app.language': language }, ...about });
  t.after(phone.stop);
  await phone.see(HOME[language]);
  // A place, because the tests share updates, and Home shows only the newest.
  await phone.see('Old Pier');
  return phone;
}

async function signIn(phone, email) {
  phone.open('sign-in');
  await phone.see('Welcome back');
  await phone.type('Email', email);
  await phone.type('Password', 'local-only');
  await phone.settled();
  await phone.press('Sign in');
  await phone.until(() => !phone.words().includes('Welcome back'), 'Being signed in');
}

for (const [platform, name] of Object.entries(PHONES)) {
  for (const language of ['en', 'ar']) {
    test(`${name}: every page for everyone opens, in ${language === 'en' ? 'English' : 'Arabic'}`, async (t) => {
      const phone = await open(t, platform, language);
      for (const [path, english, arabic] of FOR_EVERYONE) {
        phone.open(path);
        await phone.see(language === 'en' ? english : arabic);
        await phone.settled();
      }
    });
  }

  test(`${name}: a member shares an update, and everyone sees it`, async (t) => {
    const title = `Window table is free, says ${name}`;
    const member = await open(t, platform);
    await signIn(member, 'member@example.test');
    member.open('post');
    await member.type('Title', title);
    await member.type('What should people know?', 'By the shelf with the maps.');
    await member.type('Where is this?', 'Quiet');
    await member.press('Quiet Page CafeMsheireb');
    await member.settled();
    await member.press('Publish');
    await member.see('Your update is out');

    const guest = await open(t, platform);
    await guest.see(title);
  });

  test(`${name}: an approximate position is enough for the area someone is in`, async (t) => {
    const phone = await open(t, platform, 'en', { here: [25.2867, 51.5264] });
    await signIn(phone, 'member@example.test');
    phone.open('post');
    await phone.press('Use the area I am in');
    await phone.see(/^Set to Msheireb, the area you are in/);
  });

  test(`${name}: a photo from the phone goes along, without its hidden details`, async (t) => {
    const title = `The new mural is finished, says ${name}`;
    const photo = await sharp({ create: { width: 2000, height: 1500, channels: 3, background: '#8a5200' } })
      .withExif({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '25/1 17/1 12/1' } })
      .jpeg()
      .toBuffer();
    const phone = await open(t, platform, 'en', { photo });
    await signIn(phone, 'member@example.test');
    phone.open('post');
    await phone.type('Title', title);
    await phone.type('What should people know?', 'Behind the car park, on the long wall.');
    await phone.type('Where is this?', 'Lantern');
    await phone.press('Lantern StageKatara');
    await phone.press('Add a photo');
    await phone.see('Remove the photo');
    await phone.press('Publish');
    await phone.see('Your update is out');

    const [shared] = (await db.collection('discoverableItems').where('title', '==', title).get()).docs;
    const { format, width, exif } = await sharp(Buffer.from(await (await fetch(shared.data().imageUrl)).arrayBuffer())).metadata();
    assert.deepEqual([format, width, exif], ['webp', 1600, undefined]);
  });

  test(`${name}: closed in flight mode and opened again, the app knows who I am, what it had loaded and what I wrote`, async (t) => {
    const title = `New benches at the corniche, says ${name}`;
    const before = await open(t, platform);
    await signIn(before, 'member@example.test');
    before.open('post');
    await before.type('Title', title);
    await before.type('What should people know?', 'Facing the water, with shade until noon.');
    await before.type('Where is this?', 'Quiet');
    await before.press('Quiet Page CafeMsheireb');
    await before.settled();
    before.fly(true);
    await before.press('Publish');
    await before.see(/Your draft is saved on this device/);

    const phone = await open(t, platform, 'en', { stored: before.kept(), inFlight: true, here: [25.2867, 51.5264] });
    await phone.see(/^You are offline/);
    const results = () => Number.parseInt(phone.words().findLast((words) => /^\d+ results?$/.test(words)), 10);
    phone.open('explore');
    await phone.until(() => results() > 0, 'The list that had been loaded');
    const all = results();
    phone.open('explore?text=quiet%20coffee');
    await phone.until(() => results() > 0 && results() < all, 'A search through what had been loaded');
    phone.open('explore?text=near%20me');
    await phone.press('Use my location');
    await phone.until(() => results() > 0 && results() < all, 'What had been loaded and is close');
    phone.open('explore?text=zzzz');
    await phone.until(() => results() === 0, 'An end of the search');
    assert.ok(phone.words().some((words) => words.startsWith('We could not reach')), 'it says why there is nothing');
    assert.ok(!phone.words().includes('Nothing matches that yet'), 'nobody could be asked, so it does not say that there is nothing');
    phone.open('post');
    await phone.see('We brought back your unfinished draft.');
    phone.fly(false);
    await phone.press('Publish');
    await phone.see('Your update is out');
    assert.equal((await db.collection('posts').where('title', '==', title).get()).size, 1);
  });

  test(`${name}: signing out leaves nothing of the account on the phone`, async (t) => {
    const phone = await open(t, platform);
    const keepsIt = () => Object.keys(phone.kept()).some((key) => /^(app\.account|firebase:authUser)/.test(key));
    await signIn(phone, 'member@example.test');
    await phone.until(keepsIt, 'The account on the phone');
    phone.open('settings');
    await phone.press('Sign out');
    await phone.until(() => !keepsIt(), 'The phone without it');
  });

  test(`${name}: a crash closes the app, and is reported when it opens again`, async (t) => {
    const before = await open(t, platform);
    await before.crash(`Broken on purpose, on ${name}`);
    await open(t, platform, 'en', { stored: before.kept() });
    const reports = db.collection('crashes').where('platform', '==', platform);
    await eventually('the report', async () => (await reports.get()).docs.some((report) => /Broken on purpose/.test(report.get('message'))));
  });

  test(`${name}: the pages of members, organizers and staff open`, async (t) => {
    for (const [email, pages] of BEHIND_A_SIGN_IN) {
      const phone = await open(t, platform);
      await signIn(phone, email);
      for (const [path, words] of pages) {
        phone.open(path);
        await phone.see(words);
        await phone.settled();
      }
    }
  });

  test(`${name}: the clock can be read, on the picture and after it has scrolled away`, async (t) => {
    const phone = await open(t, platform);
    assert.equal(phone.clock(), 'light-content');
    phone.scroll(600);
    await phone.until(() => phone.clock() === 'dark-content', 'A dark clock on the white page');
    phone.scroll(0);
    await phone.until(() => phone.clock() === 'light-content', 'A white clock on the picture');
  });

  test(`${name}: a page makes room for the keyboard, and takes it back`, async (t) => {
    const phone = await open(t, platform);
    const keepsRoom = () => phone.has(({ props }) => props.paddingBottom === KEYBOARD);
    phone.open('sign-in');
    await phone.see('Welcome back');
    await phone.settled();
    assert.ok(!keepsRoom());
    phone.keyboard(true);
    await phone.until(keepsRoom, 'Room for the keyboard');
    phone.keyboard(false);
    await phone.until(() => !keepsRoom(), 'The room without the keyboard');
  });

  test(`${name}: the places on offer move above the keyboard`, async (t) => {
    const phone = await open(t, platform);
    await signIn(phone, 'member@example.test');
    phone.open('post');
    await phone.see('Where is this?');
    // The page ends at 508, where the keyboard begins. These end at 560, and want 12 of air below them.
    phone.lay(400, 160);
    await phone.type('Where is this?', 'Quiet');
    await phone.until(() => phone.movedTo() === 64, 'The places on offer');
  });
}

// It takes 16 seconds, and the JavaScript is the same on both phones. So one of them is enough.
test('iPhone: an answer that comes late still counts', async (t) => {
  const phone = await open(t, 'ios');
  // The app asks again after 15 seconds, and once more after that.
  phone.slow('bootstrapAccount', 16_000);
  await signIn(phone, 'member@example.test');
  phone.open('post');
  await phone.see('What did you find?');
});

// The stand-in draws no letters. These two look whether each phone gets its own way to keep them whole: on an iPhone every
// text has to have it, and on Android every theme, of which there is one for each launch screen.
test('iPhone: Arabic letters have room at both ends of a text', async (t) => {
  const phone = await open(t, 'ios', 'ar');
  const isCut = ({ tag, name, props }) => name === 'RCTText' && /[ء-ي]/.test(phone.textIn(tag)) && props.opacity !== 0 && !(props.paddingHorizontal >= 6 && props.marginHorizontal <= -6);
  for (const [path, , words] of FOR_EVERYONE) {
    phone.open(path);
    await phone.see(words);
    await phone.settled();
    assert.ok(!phone.has(isCut), path);
  }
});

test('iPhone: what lies on the left stays there in Arabic', async (t) => {
  const phone = await open(t, 'ios', 'ar');
  const moves = ({ direction, props }) => direction === 'rtl' && props.left !== props.right;
  assert.ok(!phone.has(moves), 'home');
  for (const [path, , words] of FOR_EVERYONE) {
    phone.open(path);
    await phone.see(words);
    await phone.settled();
    assert.ok(!phone.has(moves), path);
  }
});

test('Android: every theme gives Arabic letters their room', () => {
  const folder = path.join(__dirname, '..', '..', 'mobile', 'android', 'app', 'src', 'main', 'res');
  const styles = fs
    .readdirSync(folder)
    .map((name) => path.join(folder, name, 'styles.xml'))
    .filter(fs.existsSync)
    .map((file) => fs.readFileSync(file, 'utf8'))
    .join('\n');

  assert.deepEqual([...styles.matchAll(/<style name="AppTheme" parent="([^"]+)"/g)].map(([, parent]) => parent), ['Base', 'Base']);
  for (const [attribute, name] of [['android:textViewStyle', 'Text'], ['editTextStyle', 'Field']]) {
    assert.ok(styles.includes(`<item name="${attribute}">@style/${name}</item>`), `${attribute} is ${name}`);
    const [, items] = styles.match(new RegExp(`<style name="${name}"[^>]*>(.*?)</style>`, 's'));
    assert.match(items, /android:shadowRadius">16</);
    assert.match(items, /android:useBoundsForWidth"[^>]*>false</);
  }
});
