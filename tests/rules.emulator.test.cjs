/**
 * Who can read and write what, straight from a client.
 * Each row of docs/specs/VISIBILITY.md is a row here. Run with: npm run test:backend
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} = require('firebase/firestore');
const e = require('./support/emulator.cjs');

const people = {};
const ids = {};

async function outcome(work) {
  try {
    await work();
    return 'allow';
  } catch (error) {
    assert.equal(error.code, 'permission-denied', error.message);
    return 'deny';
  }
}

/** `expected` lists who is allowed. Everyone else must be denied. */
async function expectOnly(expected, work) {
  for (const [name, person] of Object.entries(people)) {
    const actual = await outcome(() => work(person.db, person.uid));
    assert.equal(actual, expected.includes(name) ? 'allow' : 'deny', `${name} should be ${expected.includes(name) ? 'allowed' : 'denied'}`);
  }
}

const EVERYONE = ['guest', 'author', 'other', 'organizer', 'moderator', 'admin'];
const STAFF = ['moderator', 'admin'];

test.before(async () => {
  await e.clearFirestore();
  people.guest = { ...e.guest(), uid: 'nobody' };
  people.author = await e.member({ username: 'Author' });
  people.other = await e.member({ username: 'Other' });
  people.organizer = await e.organizer();
  people.moderator = await e.member({ account: { role: 'moderator' } });
  people.admin = await e.member({ account: { role: 'admin' } });

  const publish = async (title) =>
    (await people.author.call('publishPost', {
      requestId: e.newRequestId(), title, text: 'Body', categoryId: 'coffee', location: { type: 'area', areaId: 'doha' },
    })).postId;
  const comment = async (postId) =>
    (await people.other.call('addComment', { requestId: e.newRequestId(), postId, text: 'Hello' })).commentId;

  ids.visible = await publish('Visible');
  ids.hidden = await publish('Hidden');
  ids.visibleComment = await comment(ids.visible);
  ids.hiddenPostComment = await comment(ids.hidden);
  await people.other.call('setReaction', { postId: ids.visible, liked: true });
  await people.other.call('submitReport', { targetType: 'post', targetId: ids.hidden, reason: 'spam' });
  await people.moderator.call('moderate', {
    requestId: e.newRequestId(), action: 'hide', rule: 'spam', targetType: 'post', targetId: ids.hidden, reason: 'Test',
  });

  const starts = Date.now() + 3600_000;
  ids.event = (await people.organizer.call('saveEvent', {
    requestId: e.newRequestId(), title: 'Event', description: 'Body', categoryId: 'events',
    location: { type: 'area', areaId: 'doha' }, promoted: true,
    startsAt: new Date(starts).toISOString(), endsAt: new Date(starts + 3600_000).toISOString(),
  })).eventId;
  await e.db.doc('places/place1').set({ state: 'published' });
  await e.db.doc('stats/current').set({ users: 1 });
  await e.db.doc('config/public').set({ flags: {} });
});

test.after(() => e.closeAll());

const item = (kind, id) => `discoverableItems/${kind}_${id}`;

test('public copies are readable by everyone, one at a time and as a bounded list', async () => {
  await expectOnly(EVERYONE, (db) => getDoc(doc(db, item('update', ids.visible))));
  await expectOnly(EVERYONE, (db) => getDocs(query(collection(db, 'discoverableItems'), limit(60))));
  await expectOnly([], (db) => getDocs(collection(db, 'discoverableItems')));
  await expectOnly([], (db) => getDocs(query(collection(db, 'discoverableItems'), limit(61))));
  await expectOnly(EVERYONE, (db) => getDoc(doc(db, 'config/public')));
});

test('a hidden post is gone for everyone but its author and staff', async () => {
  // There is no public copy, so a get finds nothing and a list cannot contain it.
  const missing = await getDoc(doc(people.guest.db, item('update', ids.hidden)));
  assert.equal(missing.exists(), false);
  const list = await getDocs(query(collection(people.other.db, 'discoverableItems'), where('kind', '==', 'update'), limit(60)));
  assert.deepEqual(list.docs.map((d) => d.data().itemId), [ids.visible]);

  await expectOnly(['author', ...STAFF], (db) => getDoc(doc(db, `posts/${ids.hidden}`)));
});

test('comments follow their item', async () => {
  const read = (id) => (db) => getDocs(query(collection(db, `${item('update', id)}/comments`), orderBy('createdAt'), limit(50)));
  await expectOnly(EVERYONE, read(ids.visible));
  await expectOnly([], read(ids.hidden));
  await expectOnly([], (db) => getDocs(collection(db, `${item('update', ids.visible)}/comments`)));
});

test('raw posts, comments and reactions are closed, including through collection groups', async () => {
  await expectOnly(['author', ...STAFF], (db) => getDoc(doc(db, `posts/${ids.visible}`)));
  await expectOnly(STAFF, (db) => getDocs(query(collection(db, 'posts'), limit(5))));
  await expectOnly(['other', ...STAFF], (db) => getDoc(doc(db, `posts/${ids.visible}/comments/${ids.visibleComment}`)));
  await expectOnly([], (db) => getDocs(query(collectionGroup(db, 'comments'), limit(5))));
  await expectOnly([], (db) => getDocs(query(collectionGroup(db, 'reactions'), limit(5))));
  await expectOnly([], (db) => getDocs(query(collectionGroup(db, 'notifications'), limit(5))));
  await expectOnly(['other'], (db) => getDoc(doc(db, `posts/${ids.visible}/reactions/${people.other.uid}`)));
  await expectOnly(['author', ...STAFF], (db) =>
    getDocs(query(collection(db, 'posts'), where('userId', '==', people.author.uid), limit(5))));
});

test('no client can write public content, sources, counters or records', async () => {
  const targets = [
    item('update', 'forged'), item('update', ids.visible), 'posts/forged', `posts/${ids.visible}/comments/forged`,
    'events/forged', 'places/forged', 'organizations/forged', 'reports/forged', 'moderationActions/forged',
    'config/public', 'config/words', 'config/numbers', 'stats/current', 'usage/forged', 'crashes/forged', 'photoDrafts/forged', 'operations/forged', 'rateLimits/forged', 'deletionJobs/forged',
  ];
  for (const path of targets) {
    await expectOnly([], (db) => setDoc(doc(db, path), { title: 'x' }, { merge: true }));
  }
  await expectOnly([], (db, uid) => setDoc(doc(db, `posts/${ids.visible}/reactions/${uid}`), { type: 'like' }));
  await expectOnly([], (db) => deleteDoc(doc(db, item('update', ids.visible))));
  await expectOnly([], (db) => deleteDoc(doc(db, `posts/${ids.visible}`)));
});

test('the switches, the words of names and the open book are for everyone, and nothing else in config is', async () => {
  for (const path of ['config/public', 'config/words', 'config/numbers']) {
    await expectOnly(EVERYONE, (db) => getDoc(doc(db, path)));
  }
  await expectOnly([], (db) => getDoc(doc(db, 'config/anything-else')));
  await expectOnly([], (db) => getDocs(query(collection(db, 'config'), limit(5))));
});

test('server records are unreadable', async () => {
  for (const path of ['photoDrafts/x', 'operations/x', 'rateLimits/x', 'deletionJobs/x', 'deletionReceipts/x', 'summaries/x', 'budgets/x']) {
    await expectOnly([], (db) => getDoc(doc(db, path)));
  }
});

test('an account is private to its owner, and only an admin sees another one', async () => {
  await expectOnly(['author', 'admin'], (db) => getDoc(doc(db, `users/${people.author.uid}`)));
  await expectOnly([], (db) => getDocs(query(collection(db, 'users'), limit(5))));
});

test('an owner can change the language and nothing else on the account', async () => {
  const { db, uid } = people.other;
  const ref = doc(db, `users/${uid}`);
  const settings = { language: 'ar', updatedAt: serverTimestamp() };
  assert.equal(await outcome(() => updateDoc(ref, settings)), 'allow');

  for (const change of [
    { role: 'admin' }, { status: 'active', xp: 9000 }, { username: 'admin' }, { terms: { version: 9 } },
    { organizationId: people.organizer.uid }, { privacyMode: true }, { language: 'fr' }, { bio: 'Free ads here' },
  ]) {
    const attempt = await outcome(() => updateDoc(ref, { ...change, updatedAt: serverTimestamp() }));
    assert.equal(attempt, 'deny', JSON.stringify(change));
  }
  assert.equal(await outcome(() => updateDoc(ref, { language: 'en', updatedAt: new Date(0) })), 'deny');
  assert.equal(await outcome(() => deleteDoc(ref)), 'deny');
  assert.equal(await outcome(() => updateDoc(doc(db, `users/${people.author.uid}`), settings)), 'deny');
});

test('saving works for any public item, converges when repeated, and cannot point at a hidden one', async () => {
  const { db, uid } = people.other;
  const save = (itemId, extra = {}) =>
    setDoc(doc(db, `users/${uid}/favorites/${itemId}`), { itemId, createdAt: serverTimestamp(), ...extra });

  assert.equal(await outcome(() => save(`update_${ids.visible}`)), 'allow');
  assert.equal(await outcome(() => save(`update_${ids.visible}`)), 'allow', 'saving twice is not an error');
  assert.equal(await outcome(() => save(`event_${ids.event}`)), 'allow');
  assert.equal(await outcome(() => save(`update_${ids.hidden}`)), 'deny');
  assert.equal(await outcome(() => save(`update_${ids.visible}`, { note: 'extra field' })), 'deny');
  await expectOnly(['other'], (anyDb) => getDocs(collection(anyDb, `users/${uid}/favorites`)));
  assert.equal(await outcome(() => deleteDoc(doc(db, `users/${uid}/favorites/update_${ids.visible}`))), 'allow');
});

test('an inbox belongs to one person, who can only mark it read or clear it', async () => {
  const inbox = `users/${people.author.uid}/notifications`;
  await expectOnly(['author'], (db) => getDocs(query(collection(db, inbox), orderBy('createdAt', 'desc'), limit(50))));
  await expectOnly([], (db) => getDocs(collection(db, inbox)));

  const ref = doc(people.author.db, `${inbox}/comment_${ids.visibleComment}`);
  assert.equal(await outcome(() => updateDoc(ref, { isRead: true, readAt: serverTimestamp() })), 'allow');
  assert.equal(await outcome(() => updateDoc(ref, { itemTitle: 'forged' })), 'deny');
  assert.equal(await outcome(() => updateDoc(ref, { isRead: false, readAt: serverTimestamp() })), 'deny');
  assert.equal(await outcome(() => deleteDoc(ref)), 'allow');
});

test('counts of visits and mistakes in the app are for staff, a page at a time', async () => {
  for (const [name, size] of [['usage', 80], ['crashes', 20]]) {
    await expectOnly(STAFF, (db) => getDocs(query(collection(db, name), limit(size))));
    await expectOnly([], (db) => getDocs(query(collection(db, name), limit(size + 1))));
    await expectOnly([], (db) => getDoc(doc(db, `${name}/x`)));
  }
});

test('events and organizations are visible to members and staff', async () => {
  await expectOnly(['organizer', ...STAFF], (db) => getDoc(doc(db, `events/${ids.event}`)));
  await expectOnly(['organizer', ...STAFF], (db) =>
    getDocs(query(collection(db, 'events'), where('organizationId', '==', people.organizer.uid), limit(20))));
  await expectOnly(['organizer', ...STAFF], (db) => getDoc(doc(db, `organizations/${people.organizer.uid}`)));
  await expectOnly(STAFF, (db) => getDocs(query(collection(db, 'organizations'), limit(5))));
});

test('staff records are staff only', async () => {
  await expectOnly(STAFF, (db) => getDocs(query(collection(db, 'reports'), where('status', '==', 'open'), limit(20))));
  await expectOnly(STAFF, (db) => getDocs(query(collection(db, 'moderationActions'), limit(20))));
  await expectOnly(STAFF, (db) => getDoc(doc(db, 'stats/current')));
  await expectOnly(STAFF, (db) => getDoc(doc(db, 'places/place1')));
});

test('a suspended moderator loses staff access immediately', async () => {
  const person = await e.member({ account: { role: 'moderator' } });
  const read = () => outcome(() => getDocs(query(collection(person.db, 'reports'), limit(1))));
  assert.equal(await read(), 'allow');
  await e.refs.user(person.uid).update({ status: 'suspended' });
  assert.equal(await read(), 'deny');
});
