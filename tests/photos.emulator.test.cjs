/**
 * Photos, from the phone's upload to the file people see: storage.rules, the cleaning, and that a
 * photo is readable for exactly as long as its update or event is public.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const { ref, uploadBytes, getBytes } = require('firebase/storage');
const sharp = require('../functions/node_modules/sharp');
const { getStorage } = require('../functions/node_modules/firebase-admin/lib/storage');

const e = require('./support/emulator.cjs');
const maintenance = require('../functions/src/maintenance.js');

const DAY = 24 * 3600_000;
const photoId = () => e.uniqueId('photo_').padEnd(24, '0');
const post = (extra = {}) => ({
  requestId: e.newRequestId(), title: 'Seen today', text: 'Look at this.', categoryId: 'sights', location: { type: 'area', areaId: 'doha' }, ...extra,
});
const upload = (person, id, bytes, contentType = 'image/jpeg') => uploadBytes(ref(person.storage, `uploads/${person.uid}/${id}`), bytes, { contentType });
const files = async (prefix) => (await getStorage().bucket().getFiles({ prefix }))[0].map((file) => file.name);
const status = async (url) => (await fetch(url)).status;

/** Taken sideways, with the place and the phone written into it, as phones do. */
async function phonePhoto({ width = 2400, height = 1800 } = {}) {
  return sharp({ create: { width, height, channels: 3, background: '#0e6b75' } })
    .withExif({ IFD0: { Make: 'PhoneMaker' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '25/1 17/1 12/1' } })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();
}

/** Publishes an update with a photo and returns its address. */
async function share(person) {
  const [request, id] = [post(), photoId()];
  await upload(person, id, await phonePhoto());
  await person.call('preparePhoto', { photoId: id, kind: 'update', requestId: request.requestId });
  const { postId, itemId } = await person.call('publishPost', { ...request, photoId: id });
  return { postId, itemId, id, url: (await e.read(`discoverableItems/${itemId}`)).imageUrl };
}

test.before(async () => {
  await e.clearFirestore();
  await e.refs.publicConfig().set({ flags: { photos: true } });
});
test.after(() => e.closeAll());

test('people can only send pictures, to their own place, and never read them back', async () => {
  const [person, other, unverified] = [await e.member(), await e.member(), await e.member({ verified: false })];
  const [id, bytes] = [photoId(), await phonePhoto({ width: 40, height: 30 })];
  const path = `uploads/${person.uid}/${id}`;
  const refused = async (promise) => assert.equal(await promise.then(() => 'allowed', (error) => error.code), 'storage/unauthorized');

  await refused(uploadBytes(ref(e.guest().storage, path), bytes, { contentType: 'image/jpeg' }));
  await refused(uploadBytes(ref(other.storage, path), bytes, { contentType: 'image/jpeg' }));
  await refused(upload(unverified, id, bytes));
  await refused(upload(person, id, bytes, 'text/html'));
  await refused(upload(person, id, new Uint8Array(10 * 1024 * 1024 + 1)));
  await upload(person, id, bytes);
  await upload(person, id, bytes); // Again, after an answer that never arrived.
  await refused(getBytes(ref(person.storage, path)));
  await refused(uploadBytes(ref(person.storage, `photos/update_x/${id}.webp`), bytes, { contentType: 'image/webp' }));
});

test('the public photo is turned the right way up, made smaller and says nothing about where it was taken', async () => {
  const person = await e.member();
  const { url, id, itemId } = await share(person);
  assert.equal((await sharp(await phonePhoto()).metadata()).orientation, 6, 'the test photo is a sideways one');
  const answer = await fetch(url);
  assert.equal(answer.status, 200);
  assert.equal(answer.headers.get('content-type'), 'image/webp');
  const shown = Buffer.from(await answer.arrayBuffer());
  assert.equal(shown.includes('PhoneMaker'), false);
  const metadata = await sharp(shown).metadata();
  assert.equal((await e.read(`discoverableItems/${itemId}`)).imageRatio, 0.75);
  assert.deepEqual([metadata.format, metadata.width, metadata.height, metadata.exif, metadata.orientation], ['webp', 1200, 1600, undefined, undefined]);
  assert.deepEqual(await files(`uploads/${person.uid}/${id}`), [], 'the original is gone');
});

test('repeating either step after a lost answer changes nothing', async () => {
  const person = await e.member();
  const [request, id] = [post(), photoId()];
  const prepare = { photoId: id, kind: 'update', requestId: request.requestId };
  await upload(person, id, await phonePhoto());
  await person.call('preparePhoto', prepare);
  await person.call('preparePhoto', prepare);
  const first = await person.call('publishPost', { ...request, photoId: id });
  const second = await person.call('publishPost', { ...request, photoId: id });
  assert.deepEqual(first, second);
  assert.equal((await files(`photos/${first.itemId}/`)).length, 1);
});

test('what is not a picture is refused, whatever it says it is', async () => {
  const person = await e.member();
  const [request, id] = [post(), photoId()];
  await upload(person, id, Buffer.from('<script>alert(1)</script>'), 'image/png');
  const prepare = { photoId: id, kind: 'update', requestId: request.requestId };
  assert.equal((await e.refusal(person.call('preparePhoto', prepare))).field, 'photoId');
  assert.equal((await e.refusal(person.call('publishPost', { ...request, photoId: id }))).field, 'photoId');
  assert.deepEqual(await files(`uploads/${person.uid}/${id}`), []);
});

test('a photo prepared for one update, or by one person, cannot be used for another', async () => {
  const [person, other] = [await e.member(), await e.member()];
  const [request, id] = [post(), photoId()];
  await upload(person, id, await phonePhoto());
  await person.call('preparePhoto', { photoId: id, kind: 'update', requestId: request.requestId });
  assert.equal((await e.refusal(person.call('publishPost', post({ photoId: id })))).field, 'photoId');
  assert.equal((await e.refusal(other.call('publishPost', { ...request, photoId: id }))).field, 'photoId');
  const { postId } = await person.call('publishPost', { ...request, photoId: id });
  const theirs = photoId();
  await upload(other, theirs, await phonePhoto({ width: 40, height: 30 }));
  assert.equal((await e.refusal(other.call('preparePhoto', { photoId: theirs, kind: 'update', postId }))).reason, 'not_found');
});

test('hiding an update hides its photo, restoring brings it back, deleting removes the file', async () => {
  const [person, staff] = [await e.member(), await e.member({ account: { role: 'moderator' } })];
  const { postId, itemId, url } = await share(person);
  const moderate = (action) => staff.call('moderate', { requestId: e.newRequestId(), action, rule: 'privacy', targetType: 'post', targetId: postId, reason: 'Checking the photo' });
  await moderate('hide');
  assert.equal(await status(url), 403);
  await moderate('restore');
  assert.equal(await status(url), 200);
  await person.call('deletePost', { postId });
  assert.notEqual(await status(url), 200);
  assert.deepEqual(await files(`photos/${itemId}/`), []);
});

test('a photo can be changed and taken away again', async () => {
  const person = await e.member();
  const { postId, itemId } = await share(person);
  const change = async (version, extra) =>
    person.call('updatePost', { requestId: e.newRequestId(), postId, version, title: 'Seen today', text: 'Look.', categoryId: 'sights', ...extra });

  const next = photoId();
  await upload(person, next, await phonePhoto({ width: 300, height: 200 }));
  await person.call('preparePhoto', { photoId: next, kind: 'update', postId });
  await change(1, { photoId: next });
  assert.deepEqual(await files(`photos/${itemId}/`), [`photos/${itemId}/${next}.webp`]);
  await change(2, {});
  assert.match((await e.read(`discoverableItems/${itemId}`)).imageUrl, new RegExp(next));
  await change(3, { photoId: null });
  assert.equal((await e.read(`discoverableItems/${itemId}`)).imageUrl, null);
  assert.deepEqual(await files(`photos/${itemId}/`), []);
});

test('an organizer adds a photo to an event', async () => {
  const organizer = await e.organizer();
  const id = photoId();
  const request = {
    requestId: e.newRequestId(), title: 'Night market', description: 'Food and music.', categoryId: 'events', location: { type: 'area', areaId: 'doha' },
    startsAt: new Date(Date.now() + DAY).toISOString(), endsAt: new Date(Date.now() + DAY + 3600_000).toISOString(), promoted: true,
  };
  await upload(organizer, id, await phonePhoto());
  await organizer.call('preparePhoto', { photoId: id, kind: 'event', requestId: request.requestId });
  const { itemId } = await organizer.call('saveEvent', { ...request, photoId: id });
  assert.equal(await status((await e.read(`discoverableItems/${itemId}`)).imageUrl), 200);
});

test('photos stay off until they are switched on', async () => {
  const person = await e.member();
  await e.refs.publicConfig().set({ flags: { photos: false } });
  const answer = await e.refusal(person.call('preparePhoto', { photoId: photoId(), kind: 'update', requestId: e.newRequestId() }));
  await e.refs.publicConfig().set({ flags: { photos: true } });
  assert.equal(answer.reason, 'feature_disabled');
});

test('the nightly job clears what was never finished and keeps what is shown', async () => {
  const person = await e.member();
  const shown = await share(person);
  const [abandoned, prepared, request] = [photoId(), photoId(), e.newRequestId()];
  await upload(person, abandoned, await phonePhoto({ width: 40, height: 30 }));
  await upload(person, prepared, await phonePhoto({ width: 40, height: 30 }));
  await person.call('preparePhoto', { photoId: prepared, kind: 'update', requestId: request });
  await maintenance.nightly(Date.now() + 2 * DAY);
  assert.deepEqual(await files(`uploads/${person.uid}/`), []);
  assert.equal((await e.db.collection('photoDrafts').where('uid', '==', person.uid).get()).size, 0);
  assert.equal(await status(shown.url), 200);
});

test('deleting an account removes its photos', async () => {
  const person = await e.member();
  const { itemId } = await share(person);
  await upload(person, photoId(), await phonePhoto({ width: 40, height: 30 }));
  await person.call('requestAccountDeletion', {});
  await e.eventually('the photos to disappear', async () => (await files(`photos/${itemId}/`)).length + (await files(`uploads/${person.uid}/`)).length === 0);
});
