/** Counts of visits and reports of mistakes: they add up, and they say nothing about a person. */
const assert = require('node:assert/strict');
const test = require('node:test');

const e = require('./support/emulator.cjs');
const usage = require('../functions/src/usage.js');
const { sumUsage } = require('../functions/shared');

const NOON = Date.parse('2026-12-22T09:00:00Z');
const DAY = 24 * 3600_000;
const visit = (extra = {}) => ({ platform: 'web', language: 'ar', happened: ['visit', 'results'], ...extra });
const crash = (extra = {}) => ({ platform: 'web', release: '1.0.0+ab12cd3', screen: 'Explore', message: 'TypeError: x is not a function', stack: 'TypeError: x is not a function\n    at t (https://site.test/app.123abc.js:2:4242)', ...extra });
const shards = async () => (await e.db.collection('usage').get()).docs.map((entry) => entry.data());
const crashes = async () => (await e.db.collection('crashes').get()).docs.map((entry) => entry.data());

test.beforeEach(() => e.clearFirestore());
test.after(() => e.closeAll());

test('a visit adds one to each counter it names, and leaves nothing else behind', async () => {
  const guest = e.guest();
  for (let index = 0; index < 6; index += 1) {
    await guest.call('recordVisit', visit({ happened: ['visit', 'results', 'results'] }));
  }
  await guest.call('recordVisit', visit({ platform: 'ios', language: 'en', happened: ['visit', 'opened'] }));

  const stored = await shards();
  const today = stored[0].day;
  assert.match(today, /^\d{4}-\d{2}-\d{2}$/);
  const { total, visitsBy } = sumUsage(stored, [today]);
  assert.deepEqual([total.visit, total.results, total.opened, visitsBy.platform.ios, visitsBy.language.ar], [7, 6, 1, 1, 6]);
  for (const document of stored) {
    assert.deepEqual(Object.keys(document).sort(), ['counts', 'day', 'expiresAt']);
  }
});

test('days begin at midnight in Qatar', async () => {
  await usage.recordVisit({ data: visit(), nowMs: Date.parse('2026-12-22T20:59:00Z') });
  await usage.recordVisit({ data: visit(), nowMs: Date.parse('2026-12-22T21:01:00Z') });
  assert.deepEqual((await shards()).map(({ day }) => day).sort(), ['2026-12-22', '2026-12-23']);
});

test('what is not on the list is refused', async () => {
  const guest = e.guest();
  for (const extra of [{ platform: 'fridge' }, { language: 'fr' }, { happened: [] }, { happened: ['visit', 'uid_123'] }, { happened: 'visit' }]) {
    assert.equal((await e.refusal(guest.call('recordVisit', visit(extra)))).reason, 'invalid_field');
  }
  assert.deepEqual(await shards(), []);
});

test('counting stops within a minute of being switched off', async () => {
  await usage.recordVisit({ data: visit(), nowMs: NOON + DAY });
  await e.refs.publicConfig().set({ flags: { usage: false } });
  await usage.recordVisit({ data: visit(), nowMs: NOON + DAY + 61_000 });
  await e.refs.publicConfig().set({ flags: { usage: true } });
  const { total } = sumUsage(await shards(), ['2026-12-23']);
  assert.equal(total.visit, 1);
});

test('every night the last week is compared with the goals, for each language', async () => {
  const day = (ago) => new Date(NOON - ago * DAY).toISOString().slice(0, 10);
  const counts = (foundNothing) => ({ visit: 400, results: 380, acted: 150, searched: 300, foundNothing });
  await e.db.doc(`usage/${day(1)}_0`).set({ day: day(1), counts: { web_ar: counts(90), ios_ar: counts(80), web_en: counts(9) } });
  // Neither today, which is not over, nor what is older than a week.
  await e.db.doc(`usage/${day(0)}_0`).set({ day: day(0), counts: { web_en: counts(300) } });
  await e.db.doc(`usage/${day(9)}_0`).set({ day: day(9), counts: { web_en: counts(300) } });
  assert.deepEqual(await usage.checkGoals(NOON), [{ goal: 'foundNothing', language: 'ar', share: 0.283 }]);
});

test('the same mistake is counted once for each time, with the versions it happened in', async () => {
  const guest = e.guest();
  await guest.call('reportCrash', crash());
  await guest.call('reportCrash', crash({ release: '1.0.1+ffffff0' }));
  await guest.call('reportCrash', crash({ message: 'TypeError: y is undefined' }));
  const [once, twice] = (await crashes()).sort((a, b) => a.count - b.count);
  assert.deepEqual([once.count, twice.count], [1, 2]);
  assert.deepEqual(twice.releases, ['1.0.0+ab12cd3', '1.0.1+ffffff0']);
  assert.equal(twice.stack.split('\n')[1].trim(), 'at t (app.123abc.js:2:4242)', 'the place in the code stays');
});

test('what people typed never arrives with a mistake', async () => {
  const typed = 'Unexpected token \'ه\', "هلا والله، رقمي 55123456" is not valid JSON for noor.ali@example.com, call 55123456';
  await e.guest().call('reportCrash', crash({ message: typed, stack: `Error: ${typed}\nt@https://site.test/app.123abc.js:2:4242` }));
  const [stored] = await crashes();
  const text = JSON.stringify(stored);
  for (const secret of ['هلا', '55123456', 'noor', 'example.com']) {
    assert.equal(text.includes(secret), false, secret);
  }
  assert.ok(stored.stack.includes('t@app.123abc.js:2:4242'), 'Safari and Firefox write places like an email address');
});

test('invented mistakes cannot fill the database', async () => {
  for (let index = 0; index < 60; index += 1) {
    await usage.reportCrash({ data: crash({ message: `Error: ${'x'.repeat(index + 1)}` }), nowMs: NOON });
  }
  assert.equal((await crashes()).length, 50);
  await usage.reportCrash({ data: crash({ message: 'Error: x' }), nowMs: NOON });
  assert.equal((await crashes()).find(({ message }) => message === 'Error: x').count, 2, 'known ones are still counted');
  await usage.reportCrash({ data: crash({ message: 'Error: next day' }), nowMs: NOON + DAY });
  assert.equal((await crashes()).length, 51);
});
