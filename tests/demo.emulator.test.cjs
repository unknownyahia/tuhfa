/** The database of the demo (mobile/demo) has to behave like the real one, or the demo shows another product. */
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { after, before, test } = require('node:test');

const e = require('./support/emulator.cjs');
const { fillTown } = require('../scripts/sample-town.cjs');
const { getAuth } = require('../functions/node_modules/firebase-admin/lib/auth');
const { getStorage } = require('../functions/node_modules/firebase-admin/lib/storage');
const { photoFile, toText } = require('./support/town.cjs');

const root = path.join(__dirname, '..');

before(e.clearFirestore);
after(e.closeAll);

async function readAll(collections) {
  const found = [];
  for (const collection of collections) {
    for (const entry of (await collection.get()).docs) {
      found.push([entry.ref.path, entry.data()], ...(await readAll(await entry.ref.listCollections())));
    }
  }
  return found;
}

test('the same town in Firestore and in memory: every document is the same', async () => {
  const nowMs = Date.now();
  await fillTown({
    nowMs,
    createPerson: async (email) => (await getAuth().createUser({ uid: email.split('@')[0], email, emailVerified: true })).uid,
    sendPhoto: (drawing, to) => getStorage().bucket().file(to).save(fs.readFileSync(photoFile(root, drawing)), { contentType: 'image/webp', resumable: false }),
  });
  const inFirestore = toText(await readAll(await e.db.listCollections()));

  const { status, stderr, stdout } = spawnSync('node', ['tests/support/inMemory.cjs', String(nowMs)], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 });
  assert.equal(status, 0, stderr);
  assert.ok(inFirestore.split('\n').length > 80, 'there is something to compare');
  assert.deepEqual(stdout.split('\n'), inFirestore.split('\n'));
});
