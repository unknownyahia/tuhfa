/**
 * The demo, as whoever follows the link in the README finds it: no server behind it and no emulators here. The app, the
 * backend and the database are all in the tab. Build it first: `npm run test:demo` does both.
 */
const assert = require('node:assert/strict');
const { after, before } = require('node:test');

const sharp = require('../../functions/node_modules/sharp');
const { journey, start, stop, visitor } = require('../support/browser.cjs');

before(() => start({ isDemo: true }));
after(stop);

/** GitHub's pages say "404" for every address without a file, and send the app along with it. */
const NO_FILE = /status of 404/;

/** A visitor of the demo. Any request to somewhere else is a mistake: the README says that nothing leaves the tab. */
async function look(options) {
  const person = await visitor({ expected: [NO_FILE], ...options });
  const left = [];
  person.page.on('request', (request) => /^https?:\/\/(?!127\.0\.0\.1)/.test(request.url()) && left.push(request.url()));
  return { ...person, as: (role) => person.radio(role).click(), leave: () => person.leave().then(() => assert.deepEqual(left, [], 'nothing leaves the tab')) };
}

journey('the demo: someone searches, shares an update with a photo, and finds it on Home', async () => {
  const title = 'The new mural is finished';
  const photo = await sharp({ create: { width: 2400, height: 1800, channels: 3, background: '#8a5200' } }).jpeg().toBuffer();
  const someone = await look();
  await someone.go('/explore?text=quiet%20cofee');
  await someone.see(/This is for “coffee”/);
  await someone.page.locator('a[href="/tuhfa/places/sample-quiet-page"]').first().click();
  await someone.see('Long tables, soft light and plenty of sockets.');

  await someone.as('Member');
  await someone.field('Title').fill(title);
  await someone.field('What should people know?').fill('Behind the car park, on the long wall.');
  await someone.field('Where is this?').fill('Lantern');
  await someone.button(/Lantern Stage/).click();
  const chooser = someone.page.waitForEvent('filechooser');
  await someone.button('Add a photo').click();
  await (await chooser).setFiles({ name: 'IMG_0001.jpg', mimeType: 'image/jpeg', buffer: photo });
  await someone.button('Remove the photo').waitFor();
  await someone.button('Publish').click();
  await someone.see('Your update is out');

  await someone.as('Guest');
  await someone.link(new RegExp(title)).click();
  const picture = someone.page.getByRole('img', { name: 'Photo with this update' }).locator('img');
  await picture.waitFor({ state: 'attached' });
  assert.deepEqual(await picture.evaluate(async (node) => (await node.decode(), [node.naturalWidth, node.naturalHeight])), [1600, 1200], 'the backend has drawn it again');
  await someone.leave();
});

journey('the demo: what an area is like now, for a member. A guest is asked to sign in', async () => {
  const someone = await look();
  await someone.go('/explore?text=quiet%20cofee%20in%20Lusail');
  await someone.button('What is Lusail like now?').click();
  await someone.see('Forgot your password?');
  await someone.as('Member');
  await someone.page.getByRole('tab', { name: 'Explore' }).click();
  await someone.page.getByRole('searchbox', { name: 'Search' }).fill('quiet cofee in Lusail');
  await someone.button('What is Lusail like now?').click();
  await someone.see('From 1 public post.');
  await someone.leave();
});

journey('the demo in Arabic: every role has its page, and a link from outside opens the right one', async () => {
  const someone = await look({ language: 'ar', width: 1280, height: 900 });
  await someone.go('/places/sample-lantern-stage');
  await someone.see('مسرح الفانوس');
  await someone.page.reload();
  await someone.see('مسرح الفانوس');
  assert.equal(someone.path(), '/tuhfa/places/sample-lantern-stage', 'the address stays in the folder');
  for (const [role, words] of [['مشرف', 'قراراتنا'], ['منظّم', 'سوق الميناء الليلي'], ['زائر', /^إلى أين/]]) {
    await someone.as(role);
    await someone.see(words);
  }
  await someone.leave();
});
