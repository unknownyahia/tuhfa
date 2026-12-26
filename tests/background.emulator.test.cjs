/**
 * Deletion, export, schedules, summaries and the leaderboard. Run with: npm run test:backend
 *
 * Scheduled work is called directly with a chosen clock, because the emulator does not run schedules.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const e = require('./support/emulator.cjs');
const maintenance = require('../functions/src/maintenance.js');
const insights = require('../functions/src/insights.js');
const moderation = require('../functions/src/moderation.js');

const HOUR = 3600_000;
const DAY = 24 * HOUR;
const post = (extra = {}) => ({
  requestId: e.newRequestId(), title: 'Quiet tables', text: 'Plenty of seats.', categoryId: 'study',
  location: { type: 'area', areaId: 'doha' }, ...extra,
});
const event = (extra = {}) => ({
  requestId: e.newRequestId(), title: 'Night market', titleAr: 'السوق الليلي', description: 'Food and music.', categoryId: 'events',
  location: { type: 'area', areaId: 'doha' }, promoted: true,
  startsAt: new Date(Date.now() + DAY).toISOString(), endsAt: new Date(Date.now() + DAY + HOUR).toISOString(), ...extra,
});

test.before(() => e.clearFirestore());
test.after(() => e.closeAll());

/** Every document in the database, as [path, data]. */
async function dump() {
  const found = [];
  const walk = async (collections) => {
    for (const collection of collections) {
      for (const ref of await collection.listDocuments()) {
        const snapshot = await ref.get();
        if (snapshot.exists) {
          found.push([ref.path, snapshot.data()]);
        }
        await walk(await ref.listCollections());
      }
    }
  };
  await walk(await e.db.listCollections());
  return found;
}

test('deleting an account erases the person everywhere', async () => {
  const [leaver, friend, staff] = [await e.organizer(), await e.member(), await e.member({ account: { role: 'moderator' } })];
  const mine = await leaver.call('publishPost', post());
  const theirs = await friend.call('publishPost', post());
  await friend.call('addComment', { requestId: e.newRequestId(), postId: mine.postId, text: 'On the leaver post' });
  await leaver.call('addComment', { requestId: e.newRequestId(), postId: theirs.postId, text: 'By the leaver' });
  await leaver.call('setReaction', { postId: theirs.postId, liked: true });
  await leaver.call('saveEvent', event());
  await friend.call('setBlock', { userId: leaver.uid, blocked: true });
  await leaver.call('submitReport', { targetType: 'post', targetId: theirs.postId, reason: 'spam' });
  // Words of the leaver are in what others reported and in what staff decided.
  const second = await leaver.call('publishPost', post({ title: 'Leaver secret' }));
  for (const { postId } of [mine, second]) {
    await friend.call('submitReport', { targetType: 'post', targetId: postId, reason: 'offensive', note: 'Leaver secret' });
  }
  await staff.call('moderate', { requestId: e.newRequestId(), action: 'hide', rule: 'offensive', targetType: 'post', targetId: second.postId, reason: 'Test' });
  await e.db.doc(`users/${leaver.uid}/favorites/${theirs.itemId}`).set({ itemId: theirs.itemId });

  assert.deepEqual(await leaver.call('requestAccountDeletion'), { status: 'queued' });
  assert.equal((await e.refusal(leaver.call('publishPost', post()))).reason, 'account_deleting');
  await e.eventually('deletion finished', async () =>
    (await e.read(`deletionJobs/${leaver.uid}`)) === null &&
    (await e.db.collection('deletionReceipts').get()).size === 1);

  const everything = await dump();
  const traces = everything.filter(([path, data]) =>
    path.includes(leaver.uid) || [leaver.uid, leaver.email, 'Leaver secret'].some((trace) => JSON.stringify(data).includes(trace)));
  assert.deepEqual(traces.map(([path]) => path), []);
  await assert.rejects(e.getAdminAuth().getUser(leaver.uid), { code: 'auth/user-not-found' });

  const other = await e.read(`discoverableItems/${theirs.itemId}`);
  assert.deepEqual([other.likeCount, other.commentCount], [0, 0], 'counts on other posts are corrected');
  const reports = (await e.db.collection('reports').get()).docs.map((doc) => doc.data());
  assert.deepEqual(
    reports.map(({ reporterUserId, status }) => `${reporterUserId === friend.uid ? 'friend' : reporterUserId} ${status}`).sort(),
    ['friend action_taken', 'friend gone', 'null open'],
    'reports survive without their sender, and nobody waits for a decision about nothing'
  );
  const [decision] = (await e.db.collection('moderationActions').get()).docs.map((doc) => doc.data());
  assert.deepEqual([decision.action, decision.rule, decision.targetUserId, decision.targetPreview], ['hide', 'offensive', null, ''], 'the decision stays, without the person');
  await staff.call('moderate', {
    requestId: e.newRequestId(), action: 'dismiss', targetType: 'post', targetId: theirs.postId, reason: 'Still works',
  });
});

test('deletion can be interrupted and run again', async () => {
  const { runDeletion } = require('../functions/src/privacy.js');
  const person = await e.member();
  await person.call('publishPost', post());
  await runDeletion(person.uid, Date.now());
  assert.deepEqual((await runDeletion(person.uid, Date.now())).posts, 0);
});

test('an old session must sign in again before deleting', async () => {
  const { requestAccountDeletion } = require('../functions/src/privacy.js');
  const nowMs = Date.now();
  const auth = { uid: 'someone', token: { auth_time: nowMs / 1000 - 11 * 60 } };
  await assert.rejects(requestAccountDeletion({ auth, nowMs }), (error) => error.details.reason === 'reauth_required');
});

test('an export holds the person’s own data and only that', async () => {
  const [person, other] = [await e.member({ username: 'Exporter' }), await e.member()];
  const { postId } = await person.call('publishPost', post({ title: 'Mine' }));
  await other.call('addComment', { requestId: e.newRequestId(), postId, text: 'Not mine' });
  const data = JSON.parse((await person.call('exportMyData')).json);
  assert.equal(data.profile.email, person.email);
  assert.deepEqual(data.posts.map((entry) => entry.title), ['Mine']);
  assert.deepEqual(data.comments, []);
  assert.equal(data.notifications.length, 1);
});

test('the hourly sweep closes ended events and drops their public copy a month later', async () => {
  const host = await e.organizer();
  const { eventId, itemId } = await host.call('saveEvent', event());
  await maintenance.sweepEvents(Date.now());
  assert.equal((await e.read(`events/${eventId}`)).state, 'published');

  await maintenance.sweepEvents(Date.now() + 2 * DAY);
  assert.equal((await e.read(`events/${eventId}`)).state, 'ended');
  assert.ok(await e.read(`discoverableItems/${itemId}`), 'a shared link still explains itself');
  await maintenance.sweepEvents(Date.now() + 40 * DAY);
  assert.equal(await e.read(`discoverableItems/${itemId}`), null);
});

test('the nightly job repairs drift, purges old deletions and writes the staff totals', async () => {
  const author = await e.member();
  const drifted = await author.call('publishPost', post());
  const hidden = await author.call('publishPost', post());
  const deleted = await author.call('publishPost', post());
  await e.db.doc(`discoverableItems/${drifted.itemId}`).update({ likeCount: 500, title: 'Tampered' });
  await e.refs.post(hidden.postId).update({ state: 'hidden' });
  await author.call('deletePost', { postId: deleted.postId });

  const first = await maintenance.nightly(Date.now());
  assert.equal(first.repaired, 2);
  const item = await e.read(`discoverableItems/${drifted.itemId}`);
  assert.deepEqual([item.likeCount, item.title], [0, 'Quiet tables']);
  assert.equal(await e.read(`discoverableItems/${hidden.itemId}`), null, 'a hidden post that leaked is removed');
  assert.ok(await e.read(`posts/${deleted.postId}`));
  assert.equal((await maintenance.nightly(Date.now())).repaired, 0, 'a second run finds nothing to do');

  await maintenance.nightly(Date.now() + 31 * DAY);
  assert.equal(await e.read(`posts/${deleted.postId}`), null);
  assert.ok((await e.read('stats/current')).users > 0);
});

test('the open book counts what was reported and how it ended, and names nothing', async () => {
  await e.clearFirestore();
  const [author, staff, ...people] = [await e.member(), await e.member({ account: { role: 'moderator' } }), await e.member(), await e.member(), await e.member()];
  const nowMs = Date.now();
  const reported = [];
  for (const [index, person] of people.entries()) {
    const { postId } = await author.call('publishPost', post({ title: `Post ${index}` }));
    const { reportId } = await person.call('submitReport', { targetType: 'post', targetId: postId, reason: 'spam' });
    reported.push({ targetType: 'post', targetId: postId, reportId });
  }
  const decide = (action, { targetType, targetId }, at = nowMs) => moderation.moderate({
    data: { requestId: e.newRequestId(), action, targetType, targetId, reason: 'Test', ...(action === 'hide' ? { rule: 'spam' } : {}) },
    auth: { uid: staff.uid, token: {} }, nowMs: at,
  });
  const { actionId } = await decide('hide', reported[0], nowMs + 2 * HOUR);
  await decide('dismiss', reported[1], nowMs + 40 * HOUR);
  await author.call('askAgain', { actionId, note: 'Please look again.' });
  await decide('restore', reported[0], nowMs + 41 * HOUR);
  await maintenance.nightly(nowMs + 42 * HOUR);

  const { reports, secondLooks, updates, days } = await e.read('config/numbers');
  assert.deepEqual(reports, { received: 3, answered: 2, withinDay: 1, medianHours: 2, hidden: 1, corrected: 0, kept: 1 });
  assert.deepEqual([secondLooks, updates, days], [{ asked: 1, changed: 1 }, 3, 30]);
  assert.ok(!/Post \d/.test(JSON.stringify(await e.read('config/numbers'))));

  // Totals of every night stay, so that growth can be seen.
  const { date } = require('../functions/shared').msToWallTime(nowMs + 42 * HOUR);
  assert.equal((await e.read(`stats/${date}`)).posts, 3);
  assert.equal((await e.read('stats/current')).openReports, 1);

  // What was decided stays on record. The words it was about do not.
  assert.match((await e.read(`moderationActions/${actionId}`)).targetPreview, /Post 0/);
  await maintenance.nightly(nowMs + 200 * DAY);
  const old = await e.read(`moderationActions/${actionId}`);
  assert.deepEqual([old.targetPreview, old.rule, old.reason], ['', 'spam', 'Test']);
  assert.equal((await e.db.collection('reports').get()).size, 1, 'answered reports are deleted after half a year, open ones are not');
});

test('the words of public names are ready for the search, and only of those', async () => {
  await e.clearFirestore();
  const author = await e.member();
  await author.call('publishPost', post({ title: 'Personal words' }));
  const place = (en, ar, state) => ({ state, name: { en, ar }, categoryId: 'coffee', extraCategoryIds: ['food'], areaId: 'doha', point: { lat: 25.28, lng: 51.53 }, updatedAt: e.Timestamp.now(), verifiedAt: null });
  await e.refs.place('open').set(place('Quiet Page', 'الصفحة الهادئة', 'published'));
  await e.refs.place('draft').set(place('Hidden Draft', null, 'draft'));
  await maintenance.nightly(Date.now());
  assert.deepEqual((await e.read('config/words')).words.split(' ').sort(), ['Page', 'Quiet', 'الصفحة', 'الهادئة'].sort());
});

/** Copies of one document, so that a job is busy for long enough to do something else meanwhile. */
async function multiply(path, count) {
  const data = await e.read(path);
  const paths = Array.from({ length: count }, (_, index) => `${path}x${String(index).padStart(2, '0')}`);
  await Promise.all(paths.map((copy) => e.db.doc(copy).set(data)));
  return paths;
}

/** The very moment something becomes true. `eventually` looks too rarely for that. */
async function theMoment(check) {
  const deadline = Date.now() + 10_000;
  while (!(await check())) {
    assert.ok(Date.now() < deadline, 'it never happened');
  }
}

test('what staff hide while a new name reaches old updates and comments stays hidden', async () => {
  const [author, other, staff] = [await e.member(), await e.member(), await e.member({ account: { role: 'moderator' } })];
  const { postId } = await author.call('publishPost', post());
  const open = await other.call('publishPost', post());
  const { commentId } = await author.call('addComment', { requestId: e.newRequestId(), postId: open.postId, text: 'Mine' });
  const posts = await multiply(`posts/${postId}`, 25);
  const comments = await multiply(`posts/${open.postId}/comments/${commentId}`, 25);
  const idOf = (path) => path.split('/').pop();
  const copyOf = (path) => e.read(path.includes('/comments/') ? `discoverableItems/${open.itemId}/comments/${idOf(path)}` : `discoverableItems/update_${idOf(path)}`);
  const hide = (target) => moderation.moderate({
    data: { requestId: e.newRequestId(), action: 'hide', rule: 'spam', reason: 'Test', ...target }, auth: { uid: staff.uid, token: {} }, nowMs: Date.now(),
  });

  const refresh = maintenance.refreshAuthor(author.uid);
  await theMoment(() => copyOf(posts[0]));
  await hide({ targetType: 'post', targetId: idOf(posts.at(-1)) });
  await theMoment(() => copyOf(comments[0]));
  await hide({ targetType: 'comment', targetId: idOf(comments.at(-1)), postId: open.postId });
  await refresh;

  assert.ok(await copyOf(posts.at(-2)));
  assert.equal(await copyOf(posts.at(-1)), null);
  assert.ok(await copyOf(comments.at(-2)));
  assert.equal(await copyOf(comments.at(-1)), null);
  assert.equal((await e.read(`discoverableItems/${open.itemId}`)).commentCount, 25);
});

test('a place with a new name in a new spot takes along what was shared there', async () => {
  const [author, host] = [await e.member(), await e.organizer()];
  await e.refs.place('cafe').set({
    state: 'published', name: { en: 'Old Cafe', ar: 'المقهى القديم' }, categoryId: 'coffee', extraCategoryIds: [], tags: [], areaId: 'doha', point: { lat: 25.28, lng: 51.53 }, updatedAt: e.Timestamp.now(), verifiedAt: null,
  });
  const location = { type: 'place', placeId: 'cafe' };
  const copies = [(await author.call('publishPost', post({ location }))).itemId, (await host.call('saveEvent', event({ location }))).itemId];
  const follows = (what, isThere) => Promise.all(copies.map((id) => e.eventually(`${what} on ${id}`, async () => isThere(await e.read(`discoverableItems/${id}`)))));

  await e.refs.place('cafe').update({ name: { en: 'New Cafe', ar: 'المقهى الجديد' }, tags: ['terrace'], areaId: 'lusail', point: { lat: 25.42, lng: 51.51 } });
  await follows('the new name', ({ placeName, searchTokens }) => placeName.en === 'New Cafe' && searchTokens.includes('w:new') && !searchTokens.includes('w:old'));
  await follows('the new spot', ({ areaId, point }) => areaId === 'lusail' && point.lat === 25.42);

  await e.refs.place('cafe').update({ state: 'hidden' });
  await follows('no name of a hidden place', ({ placeName }) => placeName === null);
});

test('an organizer who loses the check mark loses it on every event, also on what is over', async () => {
  const [host, admin] = [await e.organizer(), await e.member({ account: { role: 'admin' } })];
  const [over, next] = [await host.call('saveEvent', event()), await host.call('saveEvent', event({ promoted: false }))];
  await e.refs.event(over.eventId).update({ state: 'ended' });
  assert.equal((await e.read(`discoverableItems/${over.itemId}`)).verified, true);

  await admin.call('setOrganization', { requestId: e.newRequestId(), email: host.email, name: 'Another Name', verified: false, planLevel: 'organization_basic', planStatus: 'active' });
  for (const { itemId } of [next, over]) {
    await e.eventually(`the mark to go from ${itemId}`, async () => {
      const { verified, organizerName } = await e.read(`discoverableItems/${itemId}`);
      return !verified && organizerName === 'Another Name';
    });
  }
});

/** Asks the builders themselves, so it also finds a field that somebody lets a copy borrow next year. */
test('whatever a public copy borrows is watched', async () => {
  const lenders = {
    users: { status: 'active', username: 'Name', privacyMode: false },
    places: { state: 'published', name: { en: 'Cafe', ar: 'مقهى' }, categoryId: 'coffee', extraCategoryIds: [], tags: [], areaId: 'doha', point: { lat: 25.28, lng: 51.53 } },
    organizations: { name: 'Organizer', verified: true },
  };
  const borrowed = Object.fromEntries(Object.keys(lenders).map((lender) => [lender, new Set()]));
  const read = async ({ parent: { id: lender } }) => new Proxy(lenders[lender], {
    get: (source, field) => {
      if (field !== 'then') borrowed[lender].add(field);
      return source[field];
    },
  });
  const source = { state: 'published', userId: 'u', placeId: 'p', organizationId: 'o', title: 'Title', text: 'Text', description: 'Text', categoryId: 'coffee', areaId: 'doha' };
  await maintenance.expectedItem('update', 'id', source, read);
  await maintenance.expectedItem('event', 'id', source, read);
  await maintenance.expectedComment('id', 'comment', source, read);
  for (const [lender, fields] of Object.entries(borrowed)) {
    assert.deepEqual([...fields].sort(), [...maintenance.LENT[lender]].sort(), lender);
  }
});

test('an event that is moved to a later day while the sweep runs stays open', async () => {
  const host = await e.organizer();
  const { eventId } = await host.call('saveEvent', event());
  const events = await multiply(`events/${eventId}`, 25);
  const stateOf = async (path) => (await e.read(path)).state;

  const sweep = maintenance.sweepEvents(Date.now() + 2 * DAY);
  await theMoment(async () => (await stateOf(events[0])) === 'ended');
  await e.db.doc(events.at(-1)).update({ endsAt: e.Timestamp.fromMillis(Date.now() + 5 * DAY) });
  await sweep;
  assert.deepEqual([await stateOf(events.at(-2)), await stateOf(events.at(-1))], ['ended', 'published']);
});

test('a summary uses public items, works in both languages and is cached until something changes', async () => {
  await e.clearFirestore();
  await e.refs.publicConfig().set({ flags: { summaries: true } });
  const [author, staff] = [await e.member({ username: 'Secret Name' }), await e.member({ account: { role: 'moderator' } })];
  const posts = [];
  for (const title of ['Calm corniche', 'Busy cafe', 'Forbidden words']) {
    posts.push(await author.call('publishPost', post({ title })));
  }
  await staff.call('moderate', {
    requestId: e.newRequestId(), action: 'hide', rule: 'offensive', targetType: 'post', targetId: posts[2].postId, reason: 'Test',
  });

  const english = await author.call('getAreaSummary', { areaId: 'doha', locale: 'en' });
  const arabic = await author.call('getAreaSummary', { areaId: 'doha', locale: 'ar' });
  assert.equal(english.mode, 'digest');
  assert.match(english.summary, /^People recently shared: “\u2068[^”]+\u2069” and “\u2068[^”]+\u2069”\.$/);
  assert.match(arabic.summary, /^شارك الناس مؤخرًا: «/);
  assert.equal(english.sourceItemIds.length, 2);
  assert.ok(!english.summary.includes('Forbidden'));
  const again = await author.call('getAreaSummary', { areaId: 'doha', locale: 'en' });
  assert.equal(again.generatedAt, english.generatedAt, 'served from cache');
  await author.call('publishPost', post({ title: 'New' }));
  assert.notEqual((await author.call('getAreaSummary', { areaId: 'doha', locale: 'en' })).generatedAt, english.generatedAt);
});

test('the summary provider sees text only, and a failure falls back to the digest', async () => {
  const config = require('../functions/src/config.js');
  config.SUMMARY_MODEL.value = () => 'test-model';
  const author = await e.member({ username: 'Secret Name' });
  const auth = { uid: author.uid, token: {} };
  const nowMs = Date.now();
  const ask = (locale, offset) => insights.getAreaSummary({ data: { areaId: 'doha', locale }, auth, nowMs: nowMs + offset });

  let sent;
  insights.setSummaryProvider(async (request) => {
    sent = request;
    return 'Two calm places and a busy cafe.';
  });
  assert.equal((await ask('en', 40 * 60_000)).mode, 'generated');
  assert.ok(sent.input.includes('Calm corniche'));
  for (const secret of ['Secret Name', author.uid, '51.5', '@']) {
    assert.ok(!sent.input.includes(secret), `the provider never receives ${secret}`);
  }

  insights.setSummaryProvider(async () => {
    throw new Error('provider down');
  });
  assert.equal((await ask('ar', 80 * 60_000)).mode, 'digest');
  insights.setSummaryProvider(async () => 'x'.repeat(5000));
  assert.equal((await ask('en', 120 * 60_000)).mode, 'digest', 'an answer that is too long is not shown');
  delete config.SUMMARY_MODEL.value;
});

test('the leaderboard lists only people who joined it', async () => {
  const flags = (value) => e.refs.publicConfig().set({ flags: { leaderboard: value } });
  await flags(false);
  const viewer = await e.member({ username: 'Viewer' });
  assert.equal((await e.refusal(viewer.call('getLeaderboard'))).reason, 'feature_disabled');

  await flags(true);
  await e.member({ username: 'Joined', account: { xp: 90, leaderboardOptIn: true } });
  await e.member({ username: 'Private', account: { xp: 95, leaderboardOptIn: true, privacyMode: true } });
  await e.member({ username: 'Not joined', account: { xp: 99 } });
  const { entries } = await viewer.call('getLeaderboard', { limit: 10 });
  assert.deepEqual(entries.map((entry) => [entry.rank, entry.displayName]), [[1, 'Joined']]);
  assert.deepEqual(Object.keys(entries[0]).sort(), ['displayName', 'isCurrentUser', 'rank', 'xp']);
});
