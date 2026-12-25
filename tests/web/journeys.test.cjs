/**
 * The product from the outside: real Chrome, the built website, the real backend code and rules.
 * One test is one thing a person came to do. Sample data: scripts/fixtures/local-sample.json.
 */
const assert = require('node:assert/strict');
const { after, before } = require('node:test');

const sharp = require('../../functions/node_modules/sharp');
const { db, eventually, refs } = require('../support/emulator.cjs');
const { PASSWORD, journey, start, stop, visitor } = require('../support/browser.cjs');
const { limits } = require('../../scripts/measure.cjs');

const REFUSED = /Failed to load resource/;
const NO_CONNECTION = [REFUSED, /WebChannelConnection|Could not reach Cloud Firestore/];

before(start);
after(stop);

async function findItem(title) {
  const found = await db.collection('discoverableItems').where('title', '==', title).get();
  assert.equal(found.size, 1, `"${title}" should exist exactly once`);
  const item = found.docs[0].data();
  return { ...item, path: `/${item.kind}s/${item.itemId}` };
}
const countUpdates = async (title) => (await db.collection('posts').where('title', '==', title).get()).size;

journey('a guest searches in Arabic and gets to a place, without being asked for a position', async () => {
  const guest = await visitor({ language: 'ar' });
  await guest.context.addInitScript(() => {
    window.askedForPosition = 0;
    const count = () => {
      window.askedForPosition += 1;
    };
    navigator.geolocation.getCurrentPosition = count;
    navigator.geolocation.watchPosition = count;
  });
  await guest.go('/home');
  await guest.link(/بحث/).click();
  const search = guest.page.getByRole('searchbox', { name: 'بحث' });
  await search.fill('مقهى هادئ في مشيرب');
  await guest.button(/إزالة هادئ/).waitFor();
  await guest.button(/إزالة مشيرب/).waitFor();

  // The search is in the address, so it survives a reload and can be shared.
  await guest.page.waitForURL(/text=/);
  await guest.page.reload();
  assert.equal(await search.inputValue(), 'مقهى هادئ في مشيرب');

  await guest.page.locator('a[href^="/places/"]', { hasText: 'مقهى الصفحة الهادئة' }).first().click();
  await guest.page.getByRole('heading', { level: 1, name: 'مقهى الصفحة الهادئة' }).waitFor();
  await guest.see('تم التحقق من التفاصيل بواسطة تحفة');
  await guest.button('الاتجاهات').waitFor();
  assert.deepEqual(await guest.page.evaluate(() => [document.documentElement.lang, document.documentElement.dir, window.askedForPosition]), ['ar', 'rtl', 0]);
  await guest.leave();
});

journey('a search with a slip, or for something that is not there, still helps and says what it did', async () => {
  const guest = await visitor();
  await guest.go('/explore');
  const search = guest.page.getByRole('searchbox', { name: 'Search' });
  await search.fill('Marina Roasters');
  await guest.link(/Marina Roasters/).waitFor();

  // Right after another search, its answer must not count for this one. A right word is never touched.
  await search.fill('quiet cafe in msheireb');
  await guest.button('Remove Quiet').waitFor();
  await guest.button('Remove Msheireb').waitFor();
  await guest.link(/Quiet Page Cafe/).waitFor();
  await guest.notSee(/Nothing/);

  await search.fill('marina roastres');
  await guest.see('Nothing matches “roastres”. This is for “Roasters”.');
  await guest.link(/Marina Roasters/).waitFor();
  assert.equal(await search.inputValue(), 'marina roastres', 'what was typed stays as it was typed');

  await search.fill('coffee in Al Khor');
  await guest.see('Nothing in Al Khor yet. The closest come first.');
  // Lusail is closer to Al Khor than Msheireb is.
  const cafes = await guest.page.locator('a[href^="/places/"]').filter({ visible: true }).allInnerTexts();
  assert.match(cafes[0], /Marina Roasters/);

  await search.fill('events tonight in Lusail');
  await guest.see(/Nothing/);
  await search.fill('xylophones');
  await guest.see('Nothing matches that yet');
  await guest.link('Is a place missing? Tell us').waitFor();
  await guest.leave();

  const reader = await visitor({ language: 'ar' });
  await reader.go(`/explore?text=${encodeURIComponent('محمصه الماريما')}`);
  await reader.see('لا نتائج لـ«الماريما». هذه نتائج «مارينا».');
  await reader.link(/محمصة المارينا/).waitFor();
  await reader.leave();
});

journey('what a guest saves is waiting after signing in, on the same page', async () => {
  const place = await findItem('Marina Roasters');
  const guest = await visitor();
  await guest.go(place.path);
  await guest.button('Save: Marina Roasters').click();
  await guest.page.waitForURL(/sign-in/);
  await guest.field('Email').fill('guide@example.test');
  await guest.page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await guest.button('Sign in').click();

  await guest.button('Remove from saved: Marina Roasters').waitFor();
  assert.equal(guest.path(), place.path);
  await guest.go('/profile');
  await guest.link(/Marina Roasters/).waitFor();
  await guest.leave();
});

journey('an update whose answer got lost is published once', async () => {
  const title = 'Shade by the fountain';
  const member = await visitor({ expected: NO_CONNECTION });
  await member.signIn('member@example.test');
  await member.go('/post');
  await member.field('Title').fill(title);
  await member.field('What should people know?').fill('Two benches are free and it is quiet.');
  await member.field('Where is this?').fill('Lantern');
  await member.button(/Lantern Stage/).click();
  await member.see('People will see Lantern Stage, Katara. Your exact position is never shared.');

  // The backend does the work, and the connection drops before the answer arrives.
  let lost = 0;
  await member.page.route('**/publishPost', async (route) => {
    if (route.request().method() === 'POST' && lost === 0) {
      lost += 1;
      await route.fetch();
      await route.abort();
    } else {
      await route.continue();
    }
  });
  await member.button('Publish').click();
  await member.see('Your update is out');
  assert.equal(lost, 1);
  assert.equal(await countUpdates(title), 1);

  const update = await findItem(title);
  assert.equal(update.precision, 'venue');
  await member.link('See your update').click();
  await member.page.getByRole('heading', { level: 1, name: title }).waitFor();
  await member.leave();
});

journey('a photo is shared without its hidden details, and its author can take it away again', async () => {
  const title = 'The new mural is finished';
  const fromPhone = await sharp({ create: { width: 3000, height: 2250, channels: 3, background: '#8a5200' } })
    .withExif({ IFD0: { Make: 'PhoneMaker' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '25/1 17/1 12/1' } })
    .jpeg()
    .toBuffer();

  const member = await visitor();
  await member.signIn('member@example.test');
  await member.go('/post');
  await member.field('Title').fill(title);
  await member.field('What should people know?').fill('Behind the car park, on the long wall.');
  await member.field('Where is this?').fill('Lantern');
  await member.button(/Lantern Stage/).click();
  const chooser = member.page.waitForEvent('filechooser');
  await member.button('Add a photo').click();
  await (await chooser).setFiles({ name: 'IMG_0001.jpg', mimeType: 'image/jpeg', buffer: fromPhone });
  await member.button('Remove the photo').waitFor();
  assert.equal((await db.collection('photoDrafts').get()).size, 0, 'nothing is sent before Publish');
  await member.button('Publish').click();
  await member.see('Your update is out');

  const update = await findItem(title);
  const file = Buffer.from(await (await fetch(update.imageUrl)).arrayBuffer());
  const { format, width, height, exif } = await sharp(file).metadata();
  assert.deepEqual([format, width, height, exif, file.includes('PhoneMaker')], ['webp', 1600, 1200, undefined, false]);

  const guest = await visitor();
  await guest.go(update.path);
  const photo = guest.page.getByRole('img', { name: 'Photo with this update' });
  await eventually('the photo to be drawn', () => photo.locator('img').evaluate((node) => node.complete && node.naturalWidth > 0));
  await guest.notSee(/You are offline/);

  await member.go(update.path);
  await member.button('Edit').click();
  await member.button('Remove the photo').click();
  await member.button('Save').click();
  await eventually('the photo to be gone', async () => (await findItem(title)).imageUrl === null);
  await photo.waitFor({ state: 'detached' });
  await eventually('the file to be deleted', async () => (await fetch(update.imageUrl)).status !== 200);
  await guest.leave();
  await member.leave();
});

journey('a draft survives a lost connection and a closed page', async () => {
  const title = 'New benches at the corniche';
  const member = await visitor({ expected: NO_CONNECTION });
  await member.signIn('member@example.test');
  await member.go('/post');
  await member.field('Title').fill(title);
  await member.field('What should people know?').fill('Facing the water, with shade until noon.');
  await member.button('Choose an area').click();
  await member.radio('West Bay').click();
  await member.page.route('**/publishPost', (route) => route.abort());
  await member.button('Publish').click();
  await member.see(/Your draft is saved on this device/);

  await member.page.unroute('**/publishPost');
  await member.go('/post');
  await member.see('We brought back your unfinished draft.');
  assert.equal(await member.field('Title').inputValue(), title);
  await member.button('Publish').click();
  await member.see('Your update is out');
  assert.equal(await countUpdates(title), 1);
  await member.leave();
});

journey('a comment and a like reach the author, who can open the update from there', async () => {
  const update = await findItem('قهوة اليوم من إثيوبيا');
  const said = (person) => person.page.getByRole('listitem').filter({ hasText: 'Going there after work.' });
  const reader = await visitor();
  await reader.signIn('private@example.test');
  await reader.go(update.path);
  await reader.field('Write a comment').fill('Going there after work.');
  await reader.button('Send').click();
  await said(reader).waitFor();
  await reader.button(/^Like/).click();
  await eventually('the like to arrive', async () => (await refs.item('update', update.itemId).get()).get('likeCount') === update.likeCount + 1);
  await reader.leave();

  const author = await visitor();
  await author.signIn('guide@example.test');
  await author.go('/profile');
  // This person hides their name, so not even the author learns it.
  await author.link(/Tuhfa member liked “.*قهوة اليوم من إثيوبيا.*”/).waitFor();
  await author.link(/Tuhfa member commented on “.*قهوة اليوم من إثيوبيا.*”/).click();
  await said(author).waitFor();
  assert.equal(author.path(), update.path);
  await author.leave();
});

journey('an author edits an update, and an older copy cannot overwrite it', async () => {
  const update = await findItem('Clear skyline tonight');
  const [first, second] = [await visitor(), await visitor({ expected: [REFUSED] })];
  for (const person of [first, second]) {
    await person.signIn('member@example.test');
    await person.go(update.path);
    await person.button('Edit').click();
    // Ready once the stored update has been loaded.
    await person.button('Save').click({ trial: true });
  }
  await first.field('Title').fill('Clear skyline all evening');
  await first.button('Save').click();
  await first.page.getByRole('heading', { level: 1, name: 'Clear skyline all evening' }).waitFor();

  await second.field('Title').fill('Something older');
  await second.button('Save').click();
  await second.see(/This changed while you were editing/);
  assert.equal(await countUpdates('Something older'), 0);
  await first.leave();
  await second.leave();
});

journey('a report is reviewed, and what staff hide is gone for everyone at once', async () => {
  const title = 'Good evening for hamour';
  const update = await findItem(title);
  const watching = await visitor();
  await watching.go(update.path);
  await watching.page.getByRole('heading', { level: 1, name: title }).waitFor();

  const reporter = await visitor();
  await reporter.signIn('private@example.test');
  await reporter.go(update.path);
  await reporter.button('Report or block').click();
  await reporter.radio('Unsafe').click();
  await reporter.field('Add details (optional)').fill('The pier is closed at night.');
  await reporter.button('Send report').click();
  await reporter.see(/Thank you. Our team will look at it/);

  const staff = await visitor();
  await staff.signIn('moderator@example.test');
  await staff.go('/staff');
  await staff.button(/Good evening for hamour/).click();
  await staff.see(/The pier is closed at night/);
  // The rule is the one that was reported, until staff choose another.
  assert.equal(await staff.radio('Unsafe').getAttribute('aria-checked'), 'true');
  await staff.field(/Only our team sees this/).fill('Sends people to a closed pier');
  await staff.button('Hide this').click();
  await staff.see(/1 report closed/);

  // Someone who had it open loses it too, without a reload.
  await watching.see('This is not available');
  await watching.go('/explore?text=hamour');
  await watching.see('Nothing matches that yet');
  const [entry] = (await db.collection('moderationActions').where('targetId', '==', update.itemId).get()).docs;
  assert.deepEqual([entry.get('reason'), entry.get('rule')], ['Sends people to a closed pier', 'unsafe']);

  // Whoever reported it hears how it ended. Whoever wrote it reads the rule, and says that it is wrong.
  await reporter.go('/profile');
  await reporter.see(/Thank you for reporting “.*Good evening for hamour.*”. We took it down./);
  const author = await visitor();
  await author.signIn('guide@example.test');
  await author.go('/profile');
  await author.button(/We hid your update “.*Good evening for hamour.*”. See why./).click();
  await author.see('Nothing that could get someone hurt.');
  await author.notSee(/Sends people to a closed pier/);
  await author.field('Why should we change it?').fill('The pier is open until midnight in winter.');
  await author.button('Ask for a second look').click();
  await author.see(/You asked for a second look on/);

  await staff.go('/staff');
  await staff.button(/Good evening for hamour.*Asks for a second look/).click();
  await staff.see(/The pier is open until midnight in winter/);
  await staff.see(/This was your own decision/);
  await staff.field(/Only our team sees this/).fill('The harbour confirmed it');
  await staff.button('Put it back').click();
  await author.page.keyboard.press('Escape');
  await author.link(/Everyone can see “.*Good evening for hamour.*” again./).click();
  await author.page.getByRole('heading', { level: 1, name: title }).waitFor();
  assert.equal(author.path(), update.path);
  for (const person of [watching, reporter, staff, author]) await person.leave();
});

journey('staff see everything they decided, with the reason, and can take a mistake back', async () => {
  const staff = await visitor();
  await staff.signIn('admin@example.test');
  await staff.go('/staff');
  await staff.see('What we decided');
  await staff.see('Moved the pin to the pier');
  await staff.button(/^Undo: Half price today/).click();
  await staff.field(/Only our team sees this/).fill('It was a real offer');
  await staff.button('Put it back').click();
  await staff.see('Saved.');
  await eventually('the way back to be gone', async () => (await staff.page.getByRole('button', { name: /^Undo: Half price today/ }).count()) === 0);
  await staff.leave();

  const guest = await visitor();
  await guest.go('/explore?text=half%20price');
  await guest.link(/Half price today, order now/).waitFor();
  await guest.leave();
});

journey('anyone can read how it works, with the numbers the product works with', async () => {
  const guest = await visitor();
  await guest.go('/explore');
  await guest.button(/^Show first/).click();
  await guest.link('Why this order?').click();
  await guest.page.waitForURL(/how-it-works/);
  const line = (text) => guest.page.getByRole('listitem').filter({ hasText: text });
  assert.match(await line('Someone paid for it').innerText(), /10$/);
  assert.match(await line('Answered within a day').innerText(), /[1-9]\d*$/);
  await guest.see('Only share what is true.');
  await guest.leave();

  // A version that is too old says so, instead of failing in strange ways, and comes back when it may.
  const late = await visitor({ language: 'ar' });
  await late.go('/home');
  await late.page.locator('a[href^="/places/"]').first().waitFor();
  await refs.publicConfig().update({ oldestRelease: '9.0.0' });
  await late.see('يتوفر إصدار أحدث من تحفة');
  await refs.publicConfig().update({ oldestRelease: '1.0.0' });
  await late.page.getByText('يتوفر إصدار أحدث من تحفة').waitFor({ state: 'detached' });
  await late.go('/home');
  await late.page.locator('a[href^="/places/"]').first().waitFor();
  await late.leave();
});

journey('an admin pauses posting and limits the areas, and every open page follows', async () => {
  const [member, admin] = [await visitor(), await visitor()];
  await member.signIn('member@example.test');
  await member.go('/post');
  await member.field('Title').waitFor();

  await admin.signIn('admin@example.test');
  await admin.go('/staff');
  const setSwitches = async (reason) => {
    await admin.page.getByRole('switch', { name: 'New updates' }).click();
    await admin.page.getByRole('checkbox', { name: 'Lusail' }).click();
    await admin.field('Why?').fill(reason);
    await admin.button('Save').click();
    await admin.see('Saved.');
  };
  await setSwitches('Checking a wave of spam');
  await member.see('This is paused for now. Try again later.');
  await member.go('/explore');
  await member.button(/^Where\?/).click();
  await member.radio('Lusail').waitFor();
  await eventually('only all of Qatar and Lusail to be left', async () => (await member.page.getByRole('radio').count()) === 2);

  await setSwitches('The spam is gone');
  await member.go('/post');
  await member.field('Title').waitFor();
  const log = await db.collection('moderationActions').where('action', '==', 'set_config').get();
  assert.deepEqual(log.docs.map((entry) => entry.get('reason')).sort(), ['Checking a wave of spam', 'The spam is gone']);
  for (const person of [member, admin]) await person.leave();
});

journey('what a visit leads to is counted, and nothing says whose visit it was', async () => {
  const count = async () => {
    const shards = (await db.collection('usage').get()).docs.map((entry) => entry.data().counts.web_ar ?? {});
    return ['visit', 'results', 'opened', 'acted'].map((name) => shards.reduce((sum, counts) => sum + (counts[name] ?? 0), 0));
  };
  const before = await count();
  const guest = await visitor({ language: 'ar', expected: [/Broken on purpose/] });
  await guest.context.route(/google\.com/, (route) => route.abort());
  await guest.go('/home');
  await guest.page.locator('a[href^="/places/"]').first().click();
  await guest.button('الاتجاهات').click();
  await eventually('one more of each', async () => (await count()).every((number, index) => number === before[index] + 1));

  await guest.page.evaluate(() => {
    setTimeout(() => {
      throw new Error('Broken on purpose for "كلام خاص"');
    });
  });
  const reports = () => db.collection('crashes').where('screen', '==', 'Place').get();
  await eventually('the mistake to be reported', async () => (await reports()).size === 1);
  const [report] = (await reports()).docs;
  assert.equal(report.get('message'), 'Error: Broken on purpose for (text)');
  await guest.leave();

  const admin = await visitor();
  await admin.signIn('admin@example.test');
  await admin.go('/staff');
  await admin.button(/Broken on purpose/).waitFor();
  await admin.leave();
});

journey('blocking a person takes their updates away, and unblocking brings them back', async () => {
  const update = await findItem('Plenty of seats right now');
  const person = await visitor();
  await person.signIn('guide@example.test');
  await person.go(update.path);
  await person.button('Report or block').click();
  await person.button('Block this person').click();
  await person.see(/You will not see their updates/);
  await person.go('/explore?text=seats');
  await person.see('Nothing matches that yet');

  await person.go('/settings/blocked');
  await person.button('Unblock Noor').click();
  await person.see('You have not blocked anyone.');
  await person.go('/explore?text=seats');
  await person.link(/Plenty of seats right now/).waitFor();
  await person.leave();
});

journey('an organizer publishes in both languages, changes the event and cancels it', async () => {
  const organizer = await visitor({ width: 1280, height: 900 });
  await organizer.signIn('organizer@example.test');
  await organizer.go('/organizer');
  await organizer.see('1 of 5 promoted events in use');
  await organizer.field('Title in English').fill('Pearl Diving Stories');
  await organizer.field('What to expect, in English').fill('Three captains tell how it was.');
  await organizer.field('Title in Arabic').fill('حكايات الغوص');
  await organizer.field('What to expect, in Arabic').fill('ثلاثة نواخذة يروون كيف كان.');
  await organizer.field('Where?').fill('Bay Steps');
  await organizer.button(/Bay Steps/).click();
  await organizer.button('Publish event').click();
  await organizer.see('2 of 5 promoted events in use');

  const event = await findItem('Pearl Diving Stories');
  const guest = await visitor({ language: 'ar' });
  await guest.go(event.path);
  await guest.page.getByRole('heading', { level: 1, name: 'حكايات الغوص' }).waitFor();
  await guest.see('منظم موثّق');
  await guest.see('ممول');
  const saver = await visitor();
  await saver.signIn('private@example.test');
  await saver.go(event.path);
  await saver.button('Save: Pearl Diving Stories').click();
  await saver.button('Remove from saved: Pearl Diving Stories').waitFor();

  await organizer.button('Edit event: Pearl Diving Stories').click();
  await organizer.field('Title in English').fill('Stories of the Pearl Divers');
  await organizer.field('Where?').fill('Lantern');
  await organizer.button(/Lantern Stage/).click();
  await organizer.button('Save').click();
  await organizer.see('Stories of the Pearl Divers');
  await guest.see(/تغيّر الموعد أو المكان في/);
  await saver.go('/profile');
  await saver.link(/“.*Stories of the Pearl Divers.*” has a new time or place: .*, Katara\./).waitFor();
  await organizer.button('Cancel event: Stories of the Pearl Divers').click();
  await organizer.button('Cancel event').click();
  await organizer.see('1 of 5 promoted events in use');
  await guest.see('تم إلغاء هذه الفعالية.');
  await saver.link(/“.*Stories of the Pearl Divers.*” was cancelled\./).waitFor();
  for (const person of [organizer, guest, saver]) await person.leave();
});

journey('a page for organizers says no only when it knows who is there', async () => {
  const NO = 'Your account cannot do this.';
  const organizer = await visitor();
  await organizer.context.addInitScript((no) => {
    new MutationObserver(() => {
      window.saidNo ||= document.body?.innerText.includes(no) ?? false;
    }).observe(document, { childList: true, subtree: true, characterData: true });
  }, NO);
  // A new device knows nothing about the account yet, and a backend that has just been started takes a moment.
  await organizer.context.route('**/bootstrapAccount', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await organizer.go('/organizer');
  await organizer.see('Sign in first.');
  await organizer.link('Sign in').click();
  await organizer.field('Email').fill('organizer@example.test');
  await organizer.page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await organizer.button('Sign in').click();
  await organizer.see(/of 5 promoted events in use/);
  assert.equal(organizer.path(), '/organizer');
  assert.equal(await organizer.page.evaluate(() => window.saidNo ?? false), false, 'the page said no while it was still asking');
  await organizer.leave();

  const member = await visitor();
  await member.signIn('member@example.test');
  for (const path of ['/organizer', '/staff']) {
    await member.go(path);
    await member.see(NO);
  }
  await member.leave();
});

journey('a new person confirms their email before contributing, and can leave for good', async () => {
  const email = 'newcomer@example.test';
  const person = await visitor({ expected: [REFUSED] });
  // What people agree to has to say where their login is kept.
  await person.go('/legal/privacy.html');
  await person.see(/in the United States/);
  await person.see(/في الولايات المتحدة/);
  await person.go('/register');
  await person.field('Name other people will see').fill('Layla');
  await person.field('Email').fill(email);
  await person.page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await person.page.getByRole('checkbox').click();
  await person.button('Create an account').click();
  await person.page.waitForURL(/home/);

  await person.go('/post');
  await person.see('Confirm your email to contribute');
  const letters = await (await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/demo-app/oobCodes`)).json();
  await fetch(letters.oobCodes.findLast((letter) => letter.email === email).oobLink);
  await person.button('I opened the link').click();
  await person.field('Title').fill('Hello from me');
  await person.field('What should people know?').fill('My first update.');
  await person.button('Choose an area').click();
  await person.radio('Lusail').click();
  await person.button('Publish').click();
  await person.see('Your update is out');
  const update = await findItem('Hello from me');

  await person.go('/settings/delete');
  await person.page.getByLabel('Enter your password to confirm', { exact: true }).fill('not-the-password');
  await person.button('Delete my account').click();
  await person.see('That email and password do not match.');
  await person.page.getByLabel('Enter your password to confirm', { exact: true }).fill(PASSWORD);
  await person.button('Delete my account').click();
  await person.see(/Your account is being deleted/);
  await eventually('the update to disappear', async () => !(await refs.item('update', update.itemId).get()).exists);
  await eventually('the account to disappear', async () => (await db.collection('users').where('email', '==', email).get()).empty);

  await person.go('/sign-in');
  await person.field('Email').fill(email);
  await person.page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await person.button('Sign in').click();
  await person.see('That email and password do not match.');
  await person.leave();
});

journey('without a connection, what was loaded before is still there and says so', async () => {
  const guest = await visitor({ expected: NO_CONNECTION });
  await guest.go('/explore');
  await guest.link(/Quiet Page Cafe/).waitFor();
  await guest.context.route(/127\.0\.0\.1:(8080|5001|9099|9199)/, (route) => route.abort());
  await guest.page.reload();
  await guest.see(/You are offline/);
  await guest.link(/Dune Edge Camp/).waitFor();
  await guest.page.getByRole('searchbox', { name: 'Search' }).fill('quiet coffee');
  await guest.button('Remove Quiet').waitFor();
  await guest.link(/Quiet Page Cafe/).waitFor();
  await guest.notSee(/Dune Edge Camp/);
  await guest.leave();
});

journey('pages stay where they are while they load, and fetch only the pictures in sight', async () => {
  const PAGES = [['/', 390], ['/home', 390], ['/explore', 390], ['/home', 1280], ['/explore', 1280], ['/', 390, 'ar'], ['/home', 1280, 'ar']];
  for (const [path, width, language = 'en'] of PAGES) {
    const guest = await visitor({ language, width, height: width === 390 ? 844 : 900 });
    await guest.page.addInitScript(() => {
      new MutationObserver((_, watcher) => {
        if (document.querySelector('h1')) {
          window.firstWords = performance.now();
          watcher.disconnect();
        }
      }).observe(document, { childList: true, subtree: true });
    });
    await guest.go(path);
    await guest.page.locator('a[href^="/places/"], a[href^="/updates/"]').filter({ visible: true }).first().waitFor();
    await guest.page.waitForTimeout(1500);
    const { jump, pictures, typefaces } = await guest.page.evaluate(
      () =>
        new Promise((resolve) => {
          let jump = 0;
          new PerformanceObserver((list) => list.getEntries().forEach((entry) => (jump += entry.hadRecentInput ? 0 : entry.value))).observe({ type: 'layout-shift', buffered: true });
          const files = performance.getEntriesByType('resource');
          const pictures = files.filter(({ name }) => /\.(webp|jpe?g|png)(\?|$)/.test(name));
          const typefaces = files.filter(({ name }) => /\.woff2$/.test(name)).map(({ name, startTime }) => ({ name: name.split('/').pop(), isLate: startTime > window.firstWords }));
          setTimeout(() => resolve({ jump, typefaces, pictures: pictures.reduce((sum, { encodedBodySize }) => sum + encodedBodySize, 0) / 1024 }), 200);
        })
    );
    const what = `${path} at ${width} px${language === 'ar' ? ' in Arabic' : ''}`;
    console.log(`page.jump ${jump.toFixed(3)}, page.pictures ${pictures.toFixed(0)} KB: ${what}`);
    // How far a late typeface moves the page depends on what the computer shows until then. On most it is little.
    // An English page may fetch the Arabic files later, for a name in Arabic.
    const own = typefaces.filter(({ name }) => language === 'ar' || name.includes('-latin-'));
    assert.equal(own.length, language === 'ar' ? 10 : 5, `${what} uses other typefaces than it did`);
    assert.deepEqual(own.filter(({ isLate }) => isLate), [], `${what} asked for these typefaces after its first words`);
    assert.ok(jump <= limits['page.jump'].most, `${what} moves by ${jump.toFixed(3)} while it loads`);
    if (width === 390) assert.ok(pictures <= limits['page.pictures'].most, `${what} loads ${pictures.toFixed(0)} KB of pictures`);
    await guest.leave();
  }
});

journey('links, the way back, the language and the keyboard behave like a website', async () => {
  const guest = await visitor({ width: 1280, height: 900 });
  await guest.go('/');
  await guest.page.getByRole('heading', { level: 1 }).waitFor();
  await guest.button('العربية').click();
  await guest.page.waitForFunction(() => document.documentElement.dir === 'rtl');
  await guest.button('English').click();
  await guest.page.waitForFunction(() => document.documentElement.dir === 'ltr');

  await guest.go('/home');
  await guest.page.locator('a[href^="/places/"]').first().click();
  const name = await guest.page.getByRole('heading', { level: 1 }).last().innerText();
  await guest.page.waitForFunction((title) => document.title === title, `${name} | Tuhfa`);
  await guest.page.goBack();
  await guest.page.getByRole('heading', { level: 1, name: /Where to/ }).waitFor();

  // Everything can be reached and opened with the keyboard alone.
  for (let press = 0; press < 40; press += 1) {
    await guest.page.keyboard.press('Tab');
    if (await guest.page.evaluate(() => document.activeElement.getAttribute('href')?.startsWith('/places/'))) break;
  }
  const outline = await guest.page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  assert.equal(outline, 'solid', 'the focused link shows a ring');
  await guest.page.keyboard.press('Enter');
  await guest.page.waitForURL(/\/places\//);

  await guest.go('/no/such/page');
  await guest.see('This is not available');
  await guest.leave();
});
