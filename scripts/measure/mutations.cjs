/**
 * Breaks one promise at a time in a copy of the project, and expects a test to notice. A suite that
 * passes says little by itself: this says whether it would have failed. Each suite first has to pass
 * with nothing broken, or its failing would mean nothing.
 *
 *   npm run measure -- tests                 all of them, about 35 minutes
 *   npm run measure -- tests "a lost answer" those with these words, or of one suite, such as api
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');

/** [what breaks, file, the code that keeps the promise, the same without it, the suite that should notice] */
const BREAKS = [
  ['sponsored cards stand next to each other', 'functions/shared/ranking.js', 'exports.SPONSORED_SPACING = 8;', 'exports.SPONSORED_SPACING = 1;', 'shared'],
  ['the page says other points than cards get', 'functions/shared/ranking.js', 'item.verified ? exports.POINTS.checked', 'item.verified ? 25', 'shared'],
  ['a pin keeps its exact position on the phone', 'functions/shared/geo.js', 'exports.PIN_DECIMALS = 3;', 'exports.PIN_DECIMALS = 6;', 'shared'],
  ['places outside every named area cannot be found', 'functions/shared/geo.js', 'return [...named, catalog_1.OTHER_AREA_ID];', 'return named;', 'shared'],
  ['"القهوة" and "قهوة" are two words', 'functions/shared/search.js', "return word.startsWith('ال') && word.length >= 4 ? word.slice(2) : word;", 'return word;', 'shared'],
  ['a place cannot be named by a word that is a wish elsewhere', 'functions/shared/search.js', 'words: words.length > 0 ? words : typed', 'words', 'shared'],
  ['places that only mention a word come before those that are called so', 'functions/shared/search.js', 'return named.length > 0 ? named : [...items];', 'return [...items];', 'shared'],
  ['ended events stay in the list', 'functions/shared/ranking.js', 'item.endsAt <= context.nowMs', 'false', 'shared'],
  ['a goal is missed by chance', 'functions/shared/usage.js', 'rate.low > goal.atMost', 'rate.share > goal.atMost', 'shared'],
  ['anyone uploads into the folder of anyone', 'storage.rules', '        request.auth.uid == userId &&\n', '', 'photos'],
  ['a photo can be read after its update is hidden', 'storage.rules', 'allow get: if firestore.exists(/databases/(default)/documents/discoverableItems/$(itemId));', 'allow get: if true;', 'photos'],
  ['a photo keeps what the phone wrote into it', 'functions/src/photos.js', 'await photo.save(picture, {', 'await photo.save(bytes, {', 'photos'],
  ['the photo of someone else can be published', 'functions/src/photos.js', 'if (post.data()?.userId !== actor.uid) {', 'if (!post.exists) {', 'photos'],
  ['photos ignore their switch', 'functions/src/photos.js', 'if (!(await loadFlags(transaction)).photos) {', 'if (false) {', 'photos'],
  ['a list can be read without a limit', 'firestore.rules', 'return request.query.limit != null && request.query.limit <= size;', 'return true;', 'rules'],
  ['comments outlive what they are about', 'firestore.rules', 'allow list: if pageOf(50) &&\n          exists(/databases/$(database)/documents/discoverableItems/$(itemId));', 'allow list: if pageOf(50);', 'rules'],
  ['a suspended moderator keeps access', 'firestore.rules', " && me().status == 'active'", '', 'rules'],
  ['the counters are open to everyone', 'firestore.rules', 'allow list: if isStaff() && pageOf(80);', 'allow list: if pageOf(80);', 'rules'],
  ['everything in config is public', 'firestore.rules', "allow get: if document in ['words', 'numbers'];", 'allow get: if true;', 'rules'],
  ['people choose their own role', 'firestore.rules', "affectedKeys().hasOnly(['language', 'updatedAt'])", "affectedKeys().hasOnly(['language', 'updatedAt', 'role'])", 'rules'],
  ['deleting an update leaves its public copy', 'functions/src/posts.js', '      transaction.delete(refs.item("update", postId));\n', '', 'api'],
  ['a lost answer publishes twice', 'functions/src/store.js', '    if (receipt.exists) {', '    if (false) {', 'api'],
  ['a pin is stored exactly', 'functions/src/publicItems.js', 'const point = coarsenPin(location.point);', 'const point = location.point;', 'api'],
  ['members can moderate', 'functions/src/moderation.js', 'const actor = await loadActor(transaction, auth, {staff: true});', 'const actor = await loadActor(transaction, auth);', 'api'],
  ['an author is not told which rule it was', 'functions/src/moderation.js', '      rule,\n      askedAt: null,', '      rule: null,\n      askedAt: null,', 'api'],
  ['anyone can ask about the decision of someone else', 'functions/src/safety.js', 'if (decision?.targetUserId !== auth.uid ||', 'if (!decision ||', 'api'],
  ['a report about something that is gone waits forever', 'functions/src/moderation.js', 'if (!subject.exists && !isAnswerOnly) {', 'if (!subject.exists) {', 'api'],
  ['nobody hears that a saved event moved', 'functions/src/events.js', 'return whenAndWhere(before) === whenAndWhere(after) ? null : "event_changed";', 'return null;', 'api'],
  ['a typing mistake locks everyone out', 'functions/src/settings.js', 'if (!isRelease || isOlderRelease(RELEASE, oldestRelease)) {', 'if (false) {', 'api'],
  ['blocked people can comment', 'functions/src/engagement.js', 'if (blockedByOwner.exists || blockedOwner.exists) {', 'if (false) {', 'api'],
  ['more events than the plan allows', 'functions/src/events.js', 'if (!hadSlot && Object.keys(slots).length >= limit) {', 'if (false) {', 'api'],
  ['an address nobody confirmed can publish', 'functions/src/store.js', 'if (!ALLOW_UNVERIFIED_EMAIL.value() && auth.token?.email_verified !== true) {', 'if (false) {', 'api'],
  ['no limit on how often', 'functions/src/store.js', '  if (count >= rule.max) {', '  if (false) {', 'api'],
  ['an older copy overwrites a newer one', 'functions/src/posts.js', 'if (snapshot.data().version !== input.version) {', 'if (false) {', 'api'],
  ['moderators change the switches', 'functions/src/settings.js', '{admin: true}', '{staff: true}', 'api'],
  ['a hidden name is shown', 'functions/src/store.js', 'return user?.privacyMode === true || !user?.username ? null : user.username;', 'return user?.username ?? null;', 'api'],
  ['a repair puts back what staff hid meanwhile', 'functions/src/maintenance.js', 'if (!source || source.state !== "published") {', 'if (!source) {', 'background'],
  ['a deleted account leaves its words with the staff', 'functions/src/privacy.js', 'targetUserId: null, targetPreview: "",', 'targetUserId: null,', 'background'],
  ['the open book counts second looks as reports', 'functions/src/maintenance.js', 'const answered = closed.docs.filter((doc) => !isAppeal(doc))', 'const answered = closed.docs.filter(() => true)', 'background'],
  ['what people typed is kept with a crash', 'functions/src/usage.js', 'const message = scrub(v.requiredText(data, "message", 2000)).slice(0, 300);', 'const message = v.requiredText(data, "message", 2000).slice(0, 300);', 'usage'],
  ['invented crashes fill the database', 'functions/src/usage.js', 'if (count < NEW_CRASHES_A_DAY) {', 'if (true) {', 'usage'],
  ['the importer publishes what staff hid', 'scripts/import-places.cjs', 'const isHeld = current?.heldByStaff === true && next.state === \'published\';', 'const isHeld = false;', 'places'],
  ['a place without a source is published', 'scripts/import-places.cjs', "if (sources.length === 0 && (row.status === 'published' || checked !== null))", 'if (false)', 'places'],
];

/** The project without what is large and does not matter here. Libraries are shared with the original. */
function copyProject() {
  const target = fs.mkdtempSync(path.join(os.tmpdir(), 'broken-'));
  const skip = new Set(['node_modules', '.git', path.join('mobile', 'dist'), path.join('mobile', 'ios'), path.join('mobile', 'android')].map((name) => path.join(root, name)));
  fs.cpSync(root, target, { recursive: true, filter: (file) => !skip.has(file) && path.basename(file) !== 'node_modules' });
  for (const folder of ['', 'functions', 'mobile']) {
    fs.symlinkSync(path.join(root, folder, 'node_modules'), path.join(target, folder, 'node_modules'), 'dir');
  }
  return target;
}

function isNoticed(folder, suite) {
  const args = suite === 'shared' ? ['--test', 'tests/shared.test.cjs'] : ['scripts/run-tests.cjs', suite];
  return spawnSync(process.execPath, args, { cwd: folder, encoding: 'utf8', timeout: 10 * 60_000 }).status !== 0;
}

/** Returns what no test noticed. */
function measureTests(words = '', log = console.log) {
  const chosen = BREAKS.filter(([name, , , , suite]) => name.includes(words) || suite === words);
  const missed = [];
  for (const suite of new Set(chosen.map(([, , , , needed]) => needed))) {
    const folder = copyProject();
    try {
      if (isNoticed(folder, suite)) throw new Error(`"${suite}" fails with nothing broken. Repair it first.`);
      log(`passes   with nothing broken  [${suite}]`);
    } finally {
      fs.rmSync(folder, { recursive: true, force: true });
    }
  }
  for (const [name, file, promise, broken, suite] of chosen) {
    const folder = copyProject();
    try {
      const target = path.join(folder, file);
      const code = fs.readFileSync(target, 'utf8');
      if (!code.includes(promise)) throw new Error(`${file} changed, so "${name}" cannot be tried. Update scripts/measure/mutations.cjs.`);
      fs.writeFileSync(target, code.replace(promise, () => broken));
      const noticed = isNoticed(folder, suite);
      if (!noticed) missed.push(name);
      log(`${noticed ? 'noticed' : 'MISSED '}  ${name}  [${suite}]`);
    } finally {
      fs.rmSync(folder, { recursive: true, force: true });
    }
  }
  return { tried: chosen.length, missed };
}

module.exports = { BREAKS, measureTests };
