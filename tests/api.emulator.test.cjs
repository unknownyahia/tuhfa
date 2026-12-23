/**
 * Every callable, called over HTTP with real ID tokens, the way the app calls it.
 * docs/specs/API.md describes the behaviour these tests hold in place. Run with: npm run test:backend
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const e = require('./support/emulator.cjs');
const { BRAND } = require('../functions/shared');

const HOUR = 3600_000;
const area = (areaId = 'doha') => ({ type: 'area', areaId });
const post = (extra = {}) => ({
  requestId: e.newRequestId(), title: 'Quiet tables', text: 'Plenty of seats.', categoryId: 'study', location: area(), ...extra,
});
const event = (extra = {}) => ({
  requestId: e.newRequestId(), title: 'Night market', description: 'Food and music.', categoryId: 'events',
  location: area(), promoted: true,
  startsAt: new Date(Date.now() + 24 * HOUR).toISOString(),
  endsAt: new Date(Date.now() + 26 * HOUR).toISOString(),
  ...extra,
});
const place = (extra = {}) => ({
  state: 'published', name: { en: 'Souq Cafe', ar: 'مقهى السوق' }, categoryId: 'coffee', extraCategoryIds: ['food'], areaId: 'doha',
  point: { lat: 25.28671234, lng: 51.53241234 }, tags: ['quiet'], updatedAt: e.Timestamp.now(), verifiedAt: e.Timestamp.now(), ...extra,
});

test.before(() => e.clearFirestore());
test.after(() => e.closeAll());

// ---- Accounts ---------------------------------------------------------------------------------

test('bootstrapAccount creates one account however many devices ask at once', async () => {
  const person = await e.member({ bootstrap: false });
  const answers = await Promise.all(Array.from({ length: 5 }, () => person.call('bootstrapAccount', {})));
  const names = new Set(answers.map((answer) => answer.account.username));
  assert.equal(names.size, 1);

  const stored = await e.read(`users/${person.uid}`);
  assert.equal(stored.role, 'user');
  assert.equal(stored.xp, 0);
  assert.equal(stored.email, person.email);
  assert.ok(!stored.username.includes(person.email.split('@')[0]), 'the default name never comes from the email');
});

test('bootstrapAccount adds what a newer version brought and keeps what is there', async () => {
  const person = await e.member({ bootstrap: false });
  await e.refs.user(person.uid).set({ id: person.uid, email: person.email, username: 'Old Name', role: 'organization', xp: 320 });
  const { account } = await person.call('bootstrapAccount', { username: 'New Name' });
  assert.equal(account.username, 'Old Name');
  const stored = await e.read(`users/${person.uid}`);
  assert.equal(stored.role, 'organization');
  assert.equal(stored.xp, 320);
  assert.equal(stored.status, 'active');
});

test('usernames are checked', async () => {
  const person = await e.member();
  for (const username of ['a', 'x'.repeat(31), 'me@example.com', 'Admin', BRAND.name.ar, '  ', '<b>', 5]) {
    const refused = await e.refusal(person.call('updateProfile', { username }));
    assert.equal(refused.field, 'username', String(username));
  }
  for (const username of ['عائشة الكواري', 'Omar_99', 'J. P.']) {
    assert.equal((await person.call('updateProfile', { username })).account.username, username);
  }
});

test('contributing needs a sign-in, an account, a verified email, the current terms and good standing', async () => {
  assert.equal((await e.refusal(e.guest().call('publishPost', post()))).reason, 'sign_in_required');
  assert.equal((await e.refusal((await e.member({ bootstrap: false })).call('publishPost', post()))).reason, 'account_missing');
  assert.equal((await e.refusal((await e.member({ verified: false })).call('publishPost', post()))).reason, 'email_unverified');

  const noTerms = await e.member({ terms: false });
  assert.equal((await e.refusal(noTerms.call('publishPost', post()))).reason, 'terms_required');
  await noTerms.call('updateProfile', { acceptTermsVersion: 1 });
  assert.ok((await noTerms.call('publishPost', post())).postId);

  const suspended = await e.member({ account: { status: 'suspended' } });
  assert.equal((await e.refusal(suspended.call('publishPost', post()))).reason, 'account_suspended');
});

// ---- Posts ------------------------------------------------------------------------------------

test('publishPost checks every field and says which one is wrong', async () => {
  const person = await e.member();
  const cases = [
    ['requestId', { requestId: 'short' }],
    ['title', { title: '   ' }],
    ['title', { title: 'x'.repeat(81) }],
    ['text', { text: '' }],
    ['text', { text: 'x'.repeat(281) }],
    ['categoryId', { categoryId: 'shopping' }],
    ['location', { location: null }],
    ['location.type', { location: { type: 'gps', lat: 25.2, lng: 51.5 } }],
    ['location.areaId', { location: { type: 'area', areaId: 'paris' } }],
    ['location.placeId', { location: { type: 'place', placeId: 'missing' } }],
    ['location.point', { location: { type: 'pin', point: { lat: 48.85, lng: 2.35 } } }],
    ['location.point', { location: { type: 'pin', point: { lat: '25.2', lng: 51.5 } } }],
  ];
  for (const [field, change] of cases) {
    const refused = await e.refusal(person.call('publishPost', post(change)));
    assert.deepEqual([refused.reason, refused.field], ['invalid_field', field], JSON.stringify(change));
  }
  assert.ok((await person.call('publishPost', post({ title: 'ع'.repeat(80), text: '🎣'.repeat(280) }))).postId, 'counts characters, not bytes');
});

test('what is published is what was asked for, and a pin is stored coarsely', async () => {
  const person = await e.member({ username: 'Maryam' });
  const { postId, itemId } = await person.call('publishPost', post({
    title: '  Calm   bay ', location: { type: 'pin', point: { lat: 25.35481234, lng: 51.52331234 } }, lat: 1, state: 'hidden', likeCount: 99,
  }));
  const [source, item] = await Promise.all([e.read(`posts/${postId}`), e.read(`discoverableItems/${itemId}`)]);
  assert.equal(item.title, 'Calm bay');
  assert.deepEqual(item.point, { lat: 25.355, lng: 51.523 });
  assert.deepEqual(source.point, item.point, 'the exact pin is not kept anywhere');
  assert.equal(item.areaId, 'katara');
  assert.equal(item.authorName, 'Maryam');
  assert.equal(item.likeCount, 0);
  assert.equal(source.state, 'published');
  assert.ok(!JSON.stringify([source, item]).includes(person.email));
});

test('an update at a place takes the place, its real position and what the place is', async () => {
  const person = await e.member();
  await e.refs.place('souq-cafe').set(place());
  const { itemId } = await person.call('publishPost', post({ location: { type: 'place', placeId: 'souq-cafe' } }));
  const item = await e.read(`discoverableItems/${itemId}`);
  assert.equal(item.precision, 'venue');
  assert.deepEqual(item.placeName, { en: 'Souq Cafe', ar: 'مقهى السوق' });
  assert.deepEqual(item.searchTokens.filter((token) => token.startsWith('c:')), ['c:study', 'c:coffee', 'c:food']);
});

test('five copies of one request publish one post', async () => {
  const person = await e.member();
  const request = post();
  const answers = await Promise.all(Array.from({ length: 5 }, () => person.call('publishPost', request)));
  assert.equal(new Set(answers.map((answer) => answer.postId)).size, 1);
  const mine = await e.db.collection('posts').where('userId', '==', person.uid).get();
  assert.equal(mine.size, 1);

  const reused = await e.refusal(person.call('publishPost', { ...request, title: 'Something else' }));
  assert.equal(reused.reason, 'request_id_reused');
});

test('two people can use the same request id', async () => {
  const requestId = e.newRequestId();
  const [a, b] = [await e.member(), await e.member()];
  const [first, second] = [await a.call('publishPost', post({ requestId })), await b.call('publishPost', post({ requestId }))];
  assert.notEqual(first.postId, second.postId);
});

test('editing needs ownership and the current version', async () => {
  const [author, other] = [await e.member(), await e.member()];
  const { postId, itemId } = await author.call('publishPost', post());
  const edit = (version, title = 'Edited') => ({ requestId: e.newRequestId(), postId, version, title, text: 'New text', categoryId: 'coffee' });

  assert.equal((await e.refusal(other.call('updatePost', edit(1)))).reason, 'not_found');
  assert.equal((await author.call('updatePost', edit(1))).version, 2);
  assert.equal((await e.refusal(author.call('updatePost', edit(1, 'Late edit')))).reason, 'stale_version');
  const item = await e.read(`discoverableItems/${itemId}`);
  assert.equal(item.title, 'Edited');
  assert.equal(item.categoryId, 'coffee');
});

test('deleting removes the public copy at once and can be repeated', async () => {
  const [author, other] = [await e.member(), await e.member()];
  const { postId, itemId } = await author.call('publishPost', post());
  assert.equal((await e.refusal(other.call('deletePost', { postId }))).reason, 'not_found');
  await author.call('deletePost', { postId });
  await author.call('deletePost', { postId });
  assert.equal(await e.read(`discoverableItems/${itemId}`), null);
  assert.equal((await e.refusal(other.call('addComment', { requestId: e.newRequestId(), postId, text: 'Hi' }))).reason, 'not_found');
});

test('posting is limited per hour and the refusal says how long to wait', async () => {
  const person = await e.member();
  for (let index = 0; index < 10; index += 1) {
    await person.call('publishPost', post());
  }
  const refused = await e.refusal(person.call('publishPost', post()));
  assert.equal(refused.reason, 'rate_limited');
  assert.equal(refused.code, 'functions/resource-exhausted');
  assert.ok(refused.retryAfterSeconds > 3000 && refused.retryAfterSeconds <= 3600);
});

test('a feature flag stops new posts without a release', async () => {
  const person = await e.member();
  await e.refs.publicConfig().set({ flags: { posting: false } });
  assert.equal((await e.refusal(person.call('publishPost', post()))).reason, 'feature_disabled');
  await e.refs.publicConfig().delete();
  assert.ok((await person.call('publishPost', post())).postId);
});

// ---- Comments, likes and the inbox --------------------------------------------------------------

test('a comment is counted once, shown by name and announced once', async () => {
  const [author, other] = [await e.member(), await e.member({ username: 'Khalid' })];
  const { postId, itemId } = await author.call('publishPost', post());
  const request = { requestId: e.newRequestId(), postId, text: 'On my way' };
  const [first, second] = await Promise.all([other.call('addComment', request), other.call('addComment', request)]);
  assert.equal(first.commentId, second.commentId);

  assert.equal((await e.read(`discoverableItems/${itemId}`)).commentCount, 1);
  const comment = await e.read(`discoverableItems/${itemId}/comments/${first.commentId}`);
  assert.equal(comment.authorName, 'Khalid');
  const inbox = await e.db.collection(`users/${author.uid}/notifications`).get();
  assert.equal(inbox.size, 1);
  assert.equal(inbox.docs[0].data().actorName, 'Khalid');
  assert.ok(!JSON.stringify([comment, inbox.docs[0].data()]).includes(other.email));

  await other.call('deleteComment', { postId, commentId: first.commentId });
  await other.call('deleteComment', { postId, commentId: first.commentId });
  assert.equal((await e.read(`discoverableItems/${itemId}`)).commentCount, 0);
});

test('commenting on your own post tells nobody', async () => {
  const author = await e.member();
  const { postId } = await author.call('publishPost', post());
  await author.call('addComment', { requestId: e.newRequestId(), postId, text: 'Update: still quiet' });
  assert.equal((await e.db.collection(`users/${author.uid}/notifications`).get()).size, 0);
});

test('likes settle on the wanted state under repeats and races', async () => {
  const author = await e.member();
  const { postId, itemId } = await author.call('publishPost', post());
  const fans = await Promise.all(Array.from({ length: 4 }, () => e.member()));
  await Promise.all(fans.flatMap((fan) => [fan.call('setReaction', { postId, liked: true }), fan.call('setReaction', { postId, liked: true })]));
  assert.equal((await e.read(`discoverableItems/${itemId}`)).likeCount, 4);

  const inbox = e.db.collection(`users/${author.uid}/notifications`);
  await inbox.doc(`like_${postId}_${fans[0].uid}`).update({ isRead: true });
  await fans[0].call('setReaction', { postId, liked: false });
  assert.deepEqual(await fans[0].call('setReaction', { postId, liked: true }), { liked: true, likeCount: 4 });
  assert.equal((await inbox.get()).size, 4);
  assert.equal((await inbox.doc(`like_${postId}_${fans[0].uid}`).get()).data().isRead, true, 'liking again does not mark it unread');
});

test('points are off by default, and when on they are given once', async () => {
  const [author, fan] = [await e.member(), await e.member()];
  const { postId } = await author.call('publishPost', post());
  assert.equal((await e.read(`users/${author.uid}`)).xp, 0);

  await e.refs.publicConfig().set({ flags: { xp: true } });
  for (const liked of [true, false, true]) {
    await fan.call('setReaction', { postId, liked });
  }
  await author.call('setReaction', { postId, liked: true });
  assert.equal((await e.read(`users/${author.uid}`)).xp, 2, 'one fan, once, and nothing for liking yourself');
  await e.refs.publicConfig().delete();
});

// ---- Blocks and reports ---------------------------------------------------------------------------

test('a block stops interaction in both directions and can be undone', async () => {
  const [author, other] = [await e.member(), await e.member({ username: 'Other' })];
  const mine = await author.call('publishPost', post());
  const theirs = await other.call('publishPost', post());
  await author.call('setBlock', { userId: other.uid, blocked: true });
  await author.call('setBlock', { userId: other.uid, blocked: true });
  assert.equal((await e.read(`users/${author.uid}/blocks/${other.uid}`)).username, 'Other');

  assert.equal((await e.refusal(other.call('setReaction', { postId: mine.postId, liked: true }))).reason, 'blocked');
  assert.equal((await e.refusal(author.call('addComment', { requestId: e.newRequestId(), postId: theirs.postId, text: 'x' }))).reason, 'blocked');
  await author.call('setBlock', { userId: other.uid, blocked: false });
  assert.equal((await other.call('setReaction', { postId: mine.postId, liked: true })).liked, true);
  assert.equal((await e.refusal(author.call('setBlock', { userId: author.uid, blocked: true }))).field, 'userId');
});

test('posts, comments, events, places and people can all be reported, once each', async () => {
  const [author, reporter, host] = [await e.member(), await e.member(), await e.organizer()];
  const { postId } = await author.call('publishPost', post());
  const { commentId } = await author.call('addComment', { requestId: e.newRequestId(), postId, text: 'x' });
  const { eventId } = await host.call('saveEvent', event());
  await e.refs.place('reported-place').set(place());

  const targets = [
    [{ targetType: 'post', targetId: postId }, 'spam', 'closed'],
    [{ targetType: 'comment', targetId: commentId, postId }, 'offensive', 'wrong_spot'],
    [{ targetType: 'event', targetId: eventId }, 'not_happening', 'closed'],
    [{ targetType: 'place', targetId: 'reported-place' }, 'closed', 'spam'],
    [{ targetType: 'user', targetId: author.uid }, 'spam', 'not_happening'],
  ];
  for (const [target, reason, wrong] of targets) {
    const first = await reporter.call('submitReport', { ...target, reason });
    const again = await reporter.call('submitReport', { ...target, reason: 'privacy', note: 'Worse now' });
    assert.equal(first.reportId, again.reportId, target.targetType);
    const stored = await e.read(`reports/${first.reportId}`);
    assert.deepEqual([stored.reason, stored.severity, stored.status], ['privacy', 'high', 'open']);
    assert.ok(!JSON.stringify(stored).includes(author.email));
    assert.equal((await e.refusal(reporter.call('submitReport', { ...target, reason: wrong }))).field, 'reason', `${target.targetType}: ${wrong}`);
  }
  assert.equal((await e.refusal(reporter.call('submitReport', { targetType: 'post', targetId: 'missing', reason: 'spam' }))).reason, 'not_found');
  assert.equal((await e.refusal(reporter.call('submitReport', { targetType: 'comment', targetId: commentId, reason: 'spam' }))).field, 'postId');
});

// ---- Moderation -------------------------------------------------------------------------------

const decide = (action, target, extra = {}) => ({
  requestId: e.newRequestId(), action, reason: 'Test decision', ...(['hide', 'suspend_user'].includes(action) ? { rule: 'spam' } : {}), ...target, ...extra,
});
/** What waits in someone's inbox, oldest first, without the comments and likes. */
const inboxOf = async ({ uid }) =>
  (await e.db.collection(`users/${uid}/notifications`).orderBy('createdAt').get()).docs
    .map((doc) => ({ id: doc.id, ...doc.data() }))
    .filter(({ type }) => !type.endsWith('_on_post'));

test('hiding a post removes it, closes its reports and writes the audit record together', async () => {
  const [author, staff, r1, r2] = [await e.member(), await e.member({ account: { role: 'moderator' } }), await e.member(), await e.member()];
  const { postId, itemId } = await author.call('publishPost', post());
  await r1.call('addComment', { requestId: e.newRequestId(), postId, text: 'Kept' });
  const target = { targetType: 'post', targetId: postId };
  const reports = [await r1.call('submitReport', { ...target, reason: 'spam' }), await r2.call('submitReport', { ...target, reason: 'unsafe' })];

  assert.equal((await e.refusal(r1.call('moderate', decide('hide', target)))).reason, 'not_allowed');
  const request = decide('hide', target);
  const [first, second] = await Promise.all([staff.call('moderate', request), staff.call('moderate', request)]);
  assert.deepEqual(first, second);
  assert.equal(first.closedReports, 2);
  assert.equal(await e.read(`discoverableItems/${itemId}`), null);
  for (const { reportId } of reports) {
    const stored = await e.read(`reports/${reportId}`);
    assert.deepEqual([stored.status, stored.actionId], ['action_taken', first.actionId]);
  }
  const audit = await e.read(`moderationActions/${first.actionId}`);
  assert.deepEqual([audit.before, audit.after, audit.actorUserId], ['published', 'hidden', staff.uid]);
  assert.equal((await e.refusal(author.call('updatePost', { requestId: e.newRequestId(), postId, version: 1, title: 'x', text: 'x', categoryId: 'food' }))).reason, 'not_found');

  await staff.call('moderate', decide('restore', target));
  const restored = await e.read(`discoverableItems/${itemId}`);
  assert.equal(restored.commentCount, 1, 'the conversation comes back with the post');
});

test('whoever wrote it hears which rule it was, whoever reported it hears how it ended, and nobody hears who', async () => {
  const [author, reporter, staff] = [await e.member(), await e.member(), await e.member({ account: { role: 'moderator', username: 'Mariam the moderator' } })];
  const { postId } = await author.call('publishPost', post({ title: 'Buy my watch' }));
  const target = { targetType: 'post', targetId: postId };
  await reporter.call('submitReport', { ...target, reason: 'spam' });
  assert.equal((await e.refusal(staff.call('moderate', { ...decide('hide', target), rule: undefined }))).field, 'rule', 'there is no hiding without a rule');
  assert.equal((await e.refusal(staff.call('moderate', decide('hide', target, { rule: 'closed' })))).field, 'rule');

  const request = decide('hide', target);
  const { actionId } = await staff.call('moderate', request);
  await staff.call('moderate', request);
  await staff.call('moderate', decide('hide', target));
  const [hidden, ...more] = await inboxOf(author);
  assert.deepEqual(more, [], 'one change, one line');
  assert.deepEqual([hidden.type, hidden.rule, hidden.itemTitle, hidden.itemId, hidden.actionId], ['content_hidden', 'spam', 'Buy my watch', null, actionId]);
  const [closed, ...others] = await inboxOf(reporter);
  assert.deepEqual(others, []);
  assert.deepEqual([closed.type, closed.outcome, closed.itemTitle, closed.itemId, closed.isSecondLook], ['report_closed', 'action_taken', 'Buy my watch', null, false]);
  for (const line of [hidden, closed]) {
    assert.ok(!/Mariam|Test decision/.test(JSON.stringify(line)) && !JSON.stringify(line).includes(staff.uid), 'neither who decided nor the note for the staff');
  }

  await staff.call('moderate', decide('restore', target));
  const restored = (await inboxOf(author))[1];
  assert.deepEqual([restored.type, restored.itemId], ['content_restored', `update_${postId}`]);

  const log = await e.read(`moderationActions/${actionId}`);
  assert.deepEqual([log.actorName, log.rule, log.reason, log.targetUserId], ['Mariam the moderator', 'spam', 'Test decision', author.uid]);
  assert.match(log.targetPreview, /Buy my watch/);
});

test('an author can ask for a second look, once, and hears the answer', async () => {
  const [author, other, staff] = [await e.member(), await e.member(), await e.member({ account: { role: 'moderator' } })];
  const { postId, itemId } = await author.call('publishPost', post());
  const target = { targetType: 'post', targetId: postId };
  const { actionId } = await staff.call('moderate', decide('hide', target, { rule: 'misleading' }));
  const ask = (person, id = actionId) => person.call('askAgain', { actionId: id, note: 'It was true at noon.' });

  assert.equal((await e.refusal(ask(other))).reason, 'not_found', 'only whoever wrote it');
  const { reportId } = await ask(author);
  assert.deepEqual(await ask(author), { reportId }, 'asking twice is asking once');
  const waiting = await e.read(`reports/${reportId}`);
  assert.deepEqual([waiting.reason, waiting.severity, waiting.status, waiting.note], ['appeal', 'high', 'open', 'It was true at noon.']);
  assert.deepEqual([waiting.decision.rule, waiting.decision.reason, waiting.decision.actorUserId], ['misleading', 'Test decision', staff.uid]);
  assert.ok((await inboxOf(author))[0].askedAt, 'the page knows that the question was asked');

  await staff.call('moderate', decide('hide', target));
  assert.equal((await e.read(`reports/${reportId}`)).status, 'open', 'hiding it once more is no answer');
  await staff.call('moderate', decide('dismiss', target));
  const [, kept] = await inboxOf(author);
  assert.deepEqual([kept.type, kept.outcome, kept.isSecondLook], ['report_closed', 'dismissed', true]);
  assert.equal(await e.read(`discoverableItems/${itemId}`), null);
  assert.deepEqual(await ask(author), { reportId });
  assert.equal((await e.read(`reports/${reportId}`)).status, 'dismissed', 'the answer stands');
});

test('a suspended person can ask for a second look and do nothing else', async () => {
  const [person, staff] = [await e.member(), await e.member({ account: { role: 'moderator' } })];
  const target = { targetType: 'user', targetId: person.uid };
  const { actionId } = await staff.call('moderate', decide('suspend_user', target, { rule: 'offensive' }));
  assert.equal((await e.refusal(person.call('publishPost', post()))).reason, 'account_suspended');
  const { reportId } = await person.call('askAgain', { actionId, note: 'It was my brother.' });
  await staff.call('moderate', decide('reinstate_user', target));
  assert.equal((await e.read(`reports/${reportId}`)).status, 'action_taken');
  assert.deepEqual((await inboxOf(person)).map(({ type, rule }) => [type, rule]), [['account_suspended', 'offensive'], ['account_restored', null]]);
  assert.deepEqual(await person.call('askAgain', { actionId, note: 'Again' }), { reportId }, 'answered is answered');
  assert.equal((await e.read(`reports/${reportId}`)).status, 'action_taken');
});

test('every report can be answered, also when what it is about has changed, moved on or is gone', async () => {
  const [author, reporter, staff] = [await e.member(), await e.member(), await e.member({ account: { role: 'moderator' } })];
  const statusOf = async ({ reportId }) => (await e.read(`reports/${reportId}`)).status;

  // Put right: a place moved to its real spot. It stays, and whoever reported it can open it.
  await e.refs.place('moved-place').set(place({ name: { en: 'Moved Cafe', ar: 'مقهى منتقل' } }));
  const wrongSpot = await reporter.call('submitReport', { targetType: 'place', targetId: 'moved-place', reason: 'wrong_spot' });
  await staff.call('moderate', decide('correct', { targetType: 'place', targetId: 'moved-place' }));
  assert.equal(await statusOf(wrongSpot), 'corrected');
  const [line] = await inboxOf(reporter);
  assert.deepEqual([line.outcome, line.itemTitle, line.itemTitleAr, line.itemId], ['corrected', 'Moved Cafe', 'مقهى منتقل', 'place_moved-place']);
  const { createdAt } = await e.read(`reports/${wrongSpot.reportId}`);
  await reporter.call('submitReport', { targetType: 'place', targetId: 'moved-place', reason: 'closed' });
  const reopened = await e.read(`reports/${wrongSpot.reportId}`);
  assert.ok(reopened.createdAt.toMillis() > createdAt.toMillis() && reopened.closedAt === undefined, 'reported again: it waits from now on');

  // Gone: the author deleted it and the nightly job has purged it since.
  const { postId } = await author.call('publishPost', post());
  const gone = await reporter.call('submitReport', { targetType: 'post', targetId: postId, reason: 'spam' });
  await e.refs.post(postId).delete();
  assert.equal((await e.refusal(staff.call('moderate', decide('hide', { targetType: 'post', targetId: postId })))).reason, 'not_found');
  await staff.call('moderate', decide('dismiss', { targetType: 'post', targetId: postId }));
  assert.equal(await statusOf(gone), 'dismissed');

  // Suspending someone answers everything that was reported about them.
  const [one, two] = [await author.call('publishPost', post({ title: 'One' })), await author.call('publishPost', post({ title: 'Two' }))];
  const reports = [];
  for (const target of [{ targetType: 'post', targetId: one.postId }, { targetType: 'post', targetId: two.postId }, { targetType: 'user', targetId: author.uid }]) {
    reports.push(await reporter.call('submitReport', { ...target, reason: 'offensive' }));
  }
  const { closedReports } = await staff.call('moderate', decide('suspend_user', { targetType: 'user', targetId: author.uid }));
  assert.equal(closedReports, 3);
  assert.deepEqual(await Promise.all(reports.map(statusOf)), ['action_taken', 'action_taken', 'action_taken']);
  const told = (await inboxOf(reporter)).slice(-3).map(({ itemTitle, targetType }) => `${targetType} ${targetType === 'user' ? '' : itemTitle}`.trim()).sort();
  assert.deepEqual(told, ['post One', 'post Two', 'user']);
});

test('hiding a comment updates the count, and restoring brings it back', async () => {
  const [author, staff] = [await e.member(), await e.member({ account: { role: 'moderator' } })];
  const { postId, itemId } = await author.call('publishPost', post());
  const { commentId } = await author.call('addComment', { requestId: e.newRequestId(), postId, text: 'x' });
  const target = { targetType: 'comment', targetId: commentId, postId };
  await staff.call('moderate', decide('hide', target));
  await staff.call('moderate', decide('hide', target));
  assert.equal((await e.read(`discoverableItems/${itemId}`)).commentCount, 0);
  assert.equal(await e.read(`discoverableItems/${itemId}/comments/${commentId}`), null);
  await staff.call('moderate', decide('restore', target));
  assert.equal((await e.read(`discoverableItems/${itemId}`)).commentCount, 1);
});

test('a dismissed report leaves the item alone', async () => {
  const [author, staff, reporter] = [await e.member(), await e.member({ account: { role: 'admin' } }), await e.member()];
  const { postId, itemId } = await author.call('publishPost', post());
  const { reportId } = await reporter.call('submitReport', { targetType: 'post', targetId: postId, reason: 'other' });
  await staff.call('moderate', decide('dismiss', { targetType: 'post', targetId: postId }));
  assert.equal((await e.read(`reports/${reportId}`)).status, 'dismissed');
  assert.ok(await e.read(`discoverableItems/${itemId}`));
});

test('suspending a person hides everything they published, and reinstating brings it back', async () => {
  const [author, other, staff] = [await e.member(), await e.member(), await e.member({ account: { role: 'moderator' } })];
  const mine = await author.call('publishPost', post());
  const theirs = await other.call('publishPost', post());
  const { commentId } = await author.call('addComment', { requestId: e.newRequestId(), postId: theirs.postId, text: 'x' });
  const target = { targetType: 'user', targetId: author.uid };

  await staff.call('moderate', decide('suspend_user', target));
  await e.eventually('content hidden', async () =>
    (await e.read(`discoverableItems/${mine.itemId}`)) === null &&
    (await e.read(`discoverableItems/${theirs.itemId}/comments/${commentId}`)) === null &&
    (await e.read(`discoverableItems/${theirs.itemId}`)).commentCount === 0);

  await staff.call('moderate', decide('reinstate_user', target));
  await e.eventually('content restored', async () =>
    (await e.read(`discoverableItems/${mine.itemId}`)) !== null &&
    (await e.read(`discoverableItems/${theirs.itemId}`)).commentCount === 1);

  const admin = await e.member({ account: { role: 'admin' } });
  assert.equal((await e.refusal(staff.call('moderate', decide('suspend_user', { targetType: 'user', targetId: admin.uid })))).reason, 'not_allowed');
});

test('a new username or privacy choice reaches what was already published', async () => {
  const [author, other] = [await e.member({ username: 'Before' }), await e.member()];
  const { itemId } = await author.call('publishPost', post());
  const theirs = await other.call('publishPost', post());
  const { commentId } = await author.call('addComment', { requestId: e.newRequestId(), postId: theirs.postId, text: 'x' });

  await author.call('updateProfile', { username: 'After' });
  await e.eventually('new name', async () => (await e.read(`discoverableItems/${itemId}`)).authorName === 'After');
  await author.call('updateProfile', { privacyMode: true });
  await e.eventually('name removed', async () =>
    (await e.read(`discoverableItems/${itemId}`)).authorName === null &&
    (await e.read(`discoverableItems/${theirs.itemId}/comments/${commentId}`)).authorName === null);
});

test('only an admin changes roles and organizations, and never their own role', async () => {
  const [admin, staff, person] = [await e.member({ account: { role: 'admin' } }), await e.member({ account: { role: 'moderator' } }), await e.member()];
  const role = (email) => ({ requestId: e.newRequestId(), email, role: 'moderator', reason: 'New shift' });
  assert.equal((await e.refusal(staff.call('setUserRole', role(person.email)))).reason, 'not_allowed');
  // Someone who may not do this cannot use it to find out who has an account either.
  assert.equal((await e.refusal(staff.call('setUserRole', role('nobody@example.test')))).reason, 'not_allowed');
  assert.equal((await e.refusal(admin.call('setUserRole', role('nobody@example.test')))).reason, 'not_found');
  assert.equal((await e.refusal(admin.call('setUserRole', role(admin.email)))).reason, 'not_allowed');
  await admin.call('setUserRole', role(person.email));
  assert.equal((await e.read(`users/${person.uid}`)).role, 'moderator');

  const owner = await e.member();
  await admin.call('setOrganization', {
    requestId: e.newRequestId(), email: owner.email, name: 'Katara Crew', verified: true, planLevel: 'organization_basic', planStatus: 'trial',
  });
  const { account } = await owner.call('bootstrapAccount', {});
  assert.deepEqual([account.role, account.organization.slotLimit, account.organization.slotsUsed], ['organization', 1, 0]);
});

test('an admin turns parts of the product off and limits the areas, and it is on record', async () => {
  const [admin, staff, person] = [await e.member({ account: { role: 'admin' } }), await e.member({ account: { role: 'moderator' } }), await e.member()];
  const change = (extra) => ({ requestId: e.newRequestId(), reason: 'Quiet launch', ...extra });
  assert.equal((await e.refusal(staff.call('setPublicConfig', change({ flags: { posting: false } })))).reason, 'not_allowed');
  assert.equal((await e.refusal(admin.call('setPublicConfig', change({ flags: { everything: true } })))).field, 'flags.everything');
  assert.equal((await e.refusal(admin.call('setPublicConfig', change({ launchAreaIds: ['atlantis'] })))).field, 'launchAreaIds');
  // A version that does not exist yet would lock everyone out.
  for (const oldestRelease of ['999.0.0', '1.0', 'new', 1]) {
    assert.equal((await e.refusal(admin.call('setPublicConfig', change({ oldestRelease })))).field, 'oldestRelease', String(oldestRelease));
  }

  const { config } = await admin.call('setPublicConfig', change({ flags: { posting: false }, launchAreaIds: ['lusail'], oldestRelease: '0.9.0' }));
  assert.deepEqual([config.flags.posting, config.flags.comments, config.launchAreaIds, config.oldestRelease], [false, true, ['lusail'], '0.9.0']);
  assert.equal((await e.refusal(person.call('publishPost', post()))).reason, 'feature_disabled');

  const back = await admin.call('setPublicConfig', change({ flags: { posting: true }, launchAreaIds: [] }));
  assert.equal(back.config.oldestRelease, '0.9.0', 'what is not sent stays');
  await person.call('publishPost', post());
  const records = await e.db.collection('moderationActions').where('action', '==', 'set_config').get();
  assert.equal(records.size, 2);
  assert.ok(records.docs.every((doc) => doc.get('reason') === 'Quiet launch' && doc.get('actorUserId') === admin.uid));
});

// ---- Events -----------------------------------------------------------------------------------

test('eight simultaneous publishes cannot pass a one-slot plan', async () => {
  const host = await e.organizer();
  const results = await Promise.allSettled(Array.from({ length: 8 }, () => host.call('saveEvent', event())));
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  for (const result of results.filter((entry) => entry.status === 'rejected')) {
    assert.equal(result.reason.details.reason, 'no_event_slots');
  }
  const live = await e.db.collection('discoverableItems').where('organizationId', '==', host.uid).get();
  assert.equal(live.size, 1);
});

test('retrying one publish keeps one slot', async () => {
  const host = await e.organizer();
  const request = event();
  const [first, second] = [await host.call('saveEvent', request), await host.call('saveEvent', request)];
  assert.deepEqual(first, second);
  assert.equal(first.slotsUsed, 1);
});

test('whoever saved an event hears that it moved or was cancelled, once, and not about better words', async () => {
  const [host, saver, passer] = [await e.organizer(), await e.member(), await e.member()];
  const request = event({ title: 'Lantern walk', titleAr: 'مسيرة الفوانيس' });
  const { eventId, itemId, version } = await host.call('saveEvent', request);
  await e.db.doc(`users/${saver.uid}/favorites/${itemId}`).set({ itemId, createdAt: e.Timestamp.now() });
  await e.db.doc(`users/${passer.uid}/favorites/update_other`).set({ itemId: 'update_other', createdAt: e.Timestamp.now() });

  const words = await host.call('saveEvent', { ...request, requestId: e.newRequestId(), eventId, version, description: 'Bring a torch.' });
  assert.equal((await e.read(`discoverableItems/${itemId}`)).changedAt, null);
  const startsAt = new Date(Date.now() + 30 * HOUR).toISOString();
  const moved = { ...request, requestId: e.newRequestId(), eventId, version: words.version, startsAt, endsAt: new Date(Date.now() + 32 * HOUR).toISOString() };
  await host.call('saveEvent', moved);
  assert.ok((await e.read(`discoverableItems/${itemId}`)).changedAt, 'the page says that it moved');
  await e.eventually('the first line', async () => (await inboxOf(saver)).length === 1);
  await host.call('cancelEvent', { eventId });
  await e.eventually('the second line', async () => (await inboxOf(saver)).length === 2);

  const [changed, cancelled] = await inboxOf(saver);
  assert.deepEqual([changed.type, changed.itemTitleAr, changed.itemId, changed.startsAt.toDate().toISOString()], ['event_changed', 'مسيرة الفوانيس', itemId, startsAt]);
  assert.equal(cancelled.type, 'event_cancelled');
  assert.deepEqual(await inboxOf(passer), []);

  // The background job can run twice for one change.
  const { tellSavers } = require('../functions/src/events.js');
  const after = await e.read(`events/${eventId}`);
  assert.equal(await tellSavers(eventId, { ...after, eventStatus: 'scheduled' }, after, Date.now()), 1);
  assert.equal((await inboxOf(saver)).length, 2);
  assert.equal(await tellSavers(eventId, { ...after, eventStatus: 'scheduled' }, after, Date.now() + 40 * HOUR), 0, 'nobody needs to hear about yesterday');
});

test('cancelling frees the slot, and an ended event frees it by itself', async () => {
  const host = await e.organizer();
  const first = await host.call('saveEvent', event());
  assert.deepEqual(await host.call('cancelEvent', { eventId: first.eventId }), { eventId: first.eventId, slotsUsed: 0, slotLimit: 1 });
  assert.equal((await e.read(`discoverableItems/${first.itemId}`)).eventStatus, 'cancelled');
  await host.call('cancelEvent', { eventId: first.eventId });

  const second = await host.call('saveEvent', event());
  await e.refs.organization(host.uid).update({ [`activeEvents.${second.eventId}`]: Date.now() - 1000 });
  assert.equal((await host.call('saveEvent', event())).slotsUsed, 1);
});

test('event times need an offset, a real order and a future end', async () => {
  const host = await e.organizer();
  const at = (hours) => new Date(Date.now() + hours * HOUR).toISOString();
  const cases = [
    ['startsAt', { startsAt: '2027-01-10T18:00' }],
    ['startsAt', { startsAt: 'tomorrow' }],
    ['endsAt', { startsAt: at(5), endsAt: at(4) }],
    ['endsAt', { startsAt: at(1), endsAt: at(1 + 32 * 24) }],
    ['endsAt', { startsAt: at(-50), endsAt: at(-48) }],
    ['startsAt', { startsAt: at(24 * 400), endsAt: at(24 * 400 + 1) }],
    ['linkUrl', { linkUrl: 'http://example.com' }],
    ['linkUrl', { linkUrl: 'javascript:alert(1)' }],
  ];
  for (const [field, change] of cases) {
    assert.equal((await e.refusal(host.call('saveEvent', event(change)))).field, field, JSON.stringify(change));
  }
  const { eventId } = await host.call('saveEvent', event({ startsAt: '2027-01-10T18:00+03:00', endsAt: '2027-01-10T20:00+03:00' }));
  assert.equal((await e.read(`events/${eventId}`)).startsAt.toDate().toISOString(), '2027-01-10T15:00:00.000Z');
});

test('plans and verification decide who can publish which events', async () => {
  const member = await e.member();
  assert.equal((await e.refusal(member.call('saveEvent', event()))).reason, 'not_allowed');
  const expired = await e.organizer({ planStatus: 'inactive' });
  assert.equal((await e.refusal(expired.call('saveEvent', event()))).reason, 'plan_inactive');
  assert.equal((await expired.call('saveEvent', event({ promoted: false }))).slotsUsed, 0, 'a verified organizer may list unpromoted events');
  const unverified = await e.organizer({ verified: false });
  assert.equal((await e.refusal(unverified.call('saveEvent', event({ promoted: false })))).reason, 'not_allowed');
});

test('a downgrade keeps the running event and blocks the next one', async () => {
  const host = await e.organizer({ planLevel: 'organization_premium' });
  const running = await host.call('saveEvent', event());
  await e.refs.organization(host.uid).update({ planStatus: 'inactive' });
  const changed = await host.call('saveEvent', event({ eventId: running.eventId, version: 1, title: 'New title' }));
  assert.equal(changed.version, 2);
  assert.equal((await e.refusal(host.call('saveEvent', event()))).reason, 'plan_inactive');
});

test('one organizer cannot touch the event of another', async () => {
  const [host, rival] = [await e.organizer(), await e.organizer()];
  const { eventId } = await host.call('saveEvent', event());
  assert.equal((await e.refusal(rival.call('saveEvent', event({ eventId, version: 1 })))).reason, 'not_found');
  assert.equal((await e.refusal(rival.call('cancelEvent', { eventId }))).reason, 'not_found');
});
