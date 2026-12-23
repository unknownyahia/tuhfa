/** Building the public copies again, run the way a person runs it. */
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');

const e = require('./support/emulator.cjs');
const { buildPlaceItem } = require('../functions/src/publicItems.js');

const script = path.join(__dirname, '..', 'scripts', 'rebuild.cjs');
const cafe = {
  state: 'published', name: { en: 'Souq Cafe', ar: 'مقهى السوق' }, categoryId: 'coffee', extraCategoryIds: ['food'], areaId: 'doha',
  point: { lat: 25.2871, lng: 51.5333 }, tags: ['quiet'], summary: null, imageUrl: null, linkUrl: null, verifiedAt: null, updatedAt: e.Timestamp.now(),
};
const ids = {};

function run(env, ...flags) {
  try {
    return { ok: true, output: execFileSync(process.execPath, [script, ...flags], { encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }) };
  } catch (error) {
    return { ok: false, output: `${error.stdout}${error.stderr}` };
  }
}
const publicOf = (id) => e.read(`discoverableItems/${id}`);

before(async () => {
  await e.clearFirestore();
  await e.refs.place('souq-cafe').set(cafe);
  await e.refs.item('place', 'souq-cafe').set(buildPlaceItem('souq-cafe', cafe));
  const author = await e.member();
  const reader = await e.member();
  const publish = async (title) =>
    (await author.call('publishPost', { requestId: e.newRequestId(), title, text: 'Text', categoryId: 'study', location: { type: 'place', placeId: 'souq-cafe' } })).postId;
  ids.fine = await publish('As it should be');
  ids.changed = await publish('With old tokens');
  ids.hidden = await publish('Hidden by staff');
  ids.comment = (await reader.call('addComment', { requestId: e.newRequestId(), postId: ids.fine, text: 'Hello' })).commentId;
});
after(() => e.closeAll());

test('copies that are right are left alone', () => {
  assert.match(run({}).output, /0 of 5 public copies differ\. Nothing was written/);
});

test('a look first writes nothing, then --apply puts right what is missing, outdated or left over', async () => {
  await e.refs.item('place', 'souq-cafe').delete();
  await e.refs.item('update', ids.changed).update({ searchTokens: ['c:study'], searchVersion: 0 });
  await e.refs.post(ids.hidden).update({ state: 'hidden' });
  await e.refs.item('update', 'ghost').set({ kind: 'update', itemId: 'ghost', title: 'Its source is gone' });
  await e.refs.itemComment(ids.fine, ids.comment).delete();

  assert.match(run({}).output, /6 of 6 public copies differ/);
  assert.equal(await publicOf('place_souq-cafe'), null, 'a look writes nothing');

  // One less: with the lost comment back, the number of comments is right by itself.
  assert.match(run({}, '--apply').output, /5 of 6 public copies put right/);
  assert.equal((await publicOf('place_souq-cafe')).title, 'Souq Cafe');
  assert.ok((await publicOf(`update_${ids.changed}`)).searchTokens.includes('w:souq'));
  assert.equal(await publicOf(`update_${ids.hidden}`), null, 'what staff hid stays hidden');
  assert.equal(await publicOf('update_ghost'), null);
  assert.equal((await e.read(`discoverableItems/update_${ids.fine}/comments/${ids.comment}`)).text, 'Hello');
  assert.equal((await publicOf(`update_${ids.fine}`)).commentCount, 1);
  assert.match(run({}).output, /0 of 5 public copies differ/);
});

test('a real project needs its name twice', () => {
  const refused = run({ FIRESTORE_EMULATOR_HOST: '' }, '--project', 'live-project', '--apply');
  assert.equal(refused.ok, false);
  assert.match(refused.output, /--confirm live-project/);
  assert.match(run({}, '--aply').output, /Unknown option: --aply/);
});
