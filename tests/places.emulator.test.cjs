/** The place importer, run the way a person runs it. */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');

const { clearFirestore, closeAll, refs } = require('./support/emulator.cjs');

const script = path.join(__dirname, '..', 'scripts', 'import-places.cjs');
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'places-'));
const HEADER = 'id,status,name_en,name_ar,area,lat,lng,category,also,tags,summary_en,summary_ar,image_url,link_url,checked_on,source';
const GOOD = 'roof-garden,published,"Roof, Garden",حديقة السطح,west-bay,25.3270,51.5310,food,family,"sunset|""sky"" bar",Quiet tables,طاولات هادئة,,https://example.test,2026-12-01,osm:way/1|visit';

function run(rows, ...flags) {
  const file = path.join(folder, 'places.csv');
  fs.writeFileSync(file, `\uFEFF${[HEADER, ...rows].join('\r\n')}\r\n`);
  try {
    return { ok: true, output: execFileSync(process.execPath, [script, '--file', file, ...flags], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) };
  } catch (error) {
    return { ok: false, output: `${error.stdout}${error.stderr}` };
  }
}
const item = async (id) => (await refs.item('place', id).get()).data();

before(clearFirestore);
after(async () => {
  fs.rmSync(folder, { recursive: true });
  await closeAll();
});

test('a look first writes nothing, then --apply publishes in both languages', async () => {
  assert.match(run([GOOD]).output, /1 new.*Nothing was written/);
  assert.equal(await item('roof-garden'), undefined);

  assert.match(run([GOOD], '--apply').output, /1 new/);
  const place = await item('roof-garden');
  assert.deepEqual([place.title, place.titleAr, place.categoryId, place.verified], ['Roof, Garden', 'حديقة السطح', 'food', true]);
  for (const token of ['c:food', 'c:family', 'q:sunset', 'q:quiet', 'w:roof', 'w:سطح']) {
    assert.ok(place.searchTokens.includes(token), token);
  }
  assert.match(run([GOOD], '--apply').output, /0 new, 0 changed, 1 the same/);
});

test('one mistake stops the whole file and says where it is', async () => {
  const swapped = 'swapped,published,A,أ,west-bay,51.53,25.32,food,,,,,,,,';
  const unknown = 'nowhere,published,B,ب,atlantis,25.3,51.5,cafe,,,,,http://x.test,,2030-01-01,somebody told me';
  const { ok, output } = run([GOOD.replace('roof-garden', 'other-roof'), swapped, unknown], '--apply');
  assert.equal(ok, false);
  assert.match(output, /line 3 {2}swapped {2}mistake: the position is outside Qatar/);
  assert.match(output, /line 4 {2}nowhere {2}mistake: area "atlantis"/);
  assert.match(output, /category "cafe"/);
  assert.match(output, /image_url must start with https/);
  assert.match(output, /checked_on/);
  assert.match(output, /line 3 {2}swapped {2}mistake: source is empty/);
  assert.match(output, /source "somebody told me"/);
  assert.equal(await item('other-roof'), undefined);
});

test('hiding takes the public copy away, and a file cannot undo a moderator', async () => {
  run([GOOD.replace('published', 'hidden')], '--apply');
  assert.equal(await item('roof-garden'), undefined);
  run([GOOD], '--apply');
  assert.ok(await item('roof-garden'));

  await refs.place('roof-garden').update({ state: 'hidden', heldByStaff: true });
  await refs.item('place', 'roof-garden').delete();
  assert.match(run([GOOD], '--apply').output, /stays hidden/);
  assert.equal(await item('roof-garden'), undefined);
});

test('a pin that is far from its source, or facts that are old, are found', () => {
  const { compare } = require('../scripts/check-places.cjs');
  const row = (extra) => ({ id: 'somewhere', lat: '25.3', lng: '51.5', source: 'osm:way/1', checked_on: '', status: 'published', ...extra });
  const now = Date.parse('2026-12-23T09:00:00Z');
  const map = { 'way/1': { lat: 25.3, lng: 51.501 } };
  assert.deepEqual(compare([row(), row({ checked_on: '2026-12-01' })], map, now), []);
  assert.match(compare([row({ lat: '25.31' })], map, now)[0], /somewhere: the pin is 11\d\d m from way\/1/);
  assert.match(compare([row({ source: 'https://x.test|osm:node/7' })], map, now)[0], /node\/7 is gone from the map/);
  assert.match(compare([row({ source: 'visit' })], map, now)[0], /not on OpenStreetMap/);
  assert.match(compare([row({ source: '' })], map, now)[0], /no source/);
  assert.match(compare([row({ checked_on: '2026-05-01' })], map, now)[0], /last checked on 2026-05-01/);
});

test('a real project needs its name twice', () => {
  const flags = ['--project', 'some-real-project', '--apply'];
  const env = process.env.FIRESTORE_EMULATOR_HOST;
  delete process.env.FIRESTORE_EMULATOR_HOST;
  const { ok, output } = run([GOOD], ...flags);
  process.env.FIRESTORE_EMULATOR_HOST = env;
  assert.equal(ok, false);
  assert.match(output, /--confirm some-real-project/);
});
