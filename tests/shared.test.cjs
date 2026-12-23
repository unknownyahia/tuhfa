/** Search, ranking, places and time. Pure functions, no emulator. Run with: npm run test:shared */
const test = require('node:test');
const assert = require('node:assert/strict');
const shared = require('../functions/shared');
const corpus = require('./fixtures/search-corpus.json');

const HOUR = 3600_000;
const DAY = 24 * HOUR;
const NOW = Date.parse('2026-12-22T15:00:00Z'); // Tuesday, 18:00 in Qatar

/** One thing of each kind in every area, with two things to say about it, one in each language. */
const CITY = shared.AREAS.flatMap(({ id: areaId }, row) =>
  shared.CATEGORY_IDS.map((category, column) => {
    const wordsAt = (index) => shared.QUALITY_WORDS[shared.QUALITY_IDS[index % shared.QUALITY_IDS.length]];
    const texts = [wordsAt(row + column)[0], wordsAt(row + column + 2).find((word) => /[\u0600-\u06ff]/.test(word))];
    const names = [{ en: `Tower ${row} ${category}`, ar: `برج ${row}` }];
    return { itemId: `${areaId}-${category}`, areaId, searchTokens: shared.buildSearchTokens({ names, texts, areaId, categories: [category] }) };
  })
);

function item(extra = {}) {
  return {
    kind: 'update', itemId: 'a', areaId: 'doha', placeId: null, categoryId: 'coffee', title: 'A', point: { lat: 25.2867, lng: 51.5324 },
    startsAt: null, endsAt: null, eventStatus: null, sponsored: false, verified: false, imageUrl: null, imageRatio: null,
    likeCount: 0, commentCount: 0, activityAt: NOW - HOUR, searchTokens: ['c:coffee'], ...extra,
  };
}

const context = (extra = {}) => ({ nowMs: NOW, origin: null, query: shared.EMPTY_QUERY, ...extra });
const order = (items, extra, sort) => shared.rankItems(items, context(extra), sort).map((entry) => entry.itemId);

test('each query in the corpus means what it should', () => {
  for (const row of corpus.queries) {
    const { typed, around, ...parsed } = shared.parseQuery(row.q);
    assert.deepEqual(parsed, {
      areaId: row.area ?? null, nearMe: row.nearMe ?? false, when: row.when ?? null, categories: row.categories ?? [],
      qualities: row.qualities ?? [], words: row.words ?? [],
    }, `query: ${row.q}`);
    assert.equal(around, shared.getLandmark(parsed.areaId) ? parsed.areaId : null, `only a landmark has a middle to sort by: ${row.q}`);
  }
});

/** A small town, and what the server would send from it. */
const TOWN = [
  ['Starbucks', 'ستاربكس', 'west-bay', 'coffee', { lat: 25.3218, lng: 51.5312 }],
  ['Quiet Page Cafe', 'مقهى الصفحة الهادئة', 'msheireb', 'coffee', { lat: 25.2868, lng: 51.5262 }],
  ['Bay Grill', 'مشويات الخليج', 'lusail', 'food', { lat: 25.4181, lng: 51.5219 }],
  ['Harbour Walk', 'ممشى الميناء', 'al-wakrah', 'outdoors', { lat: 25.171, lng: 51.609 }],
].map(([en, ar, areaId, categoryId, point], index) => item({
  kind: 'place', itemId: `p${index}`, placeId: `p${index}`, areaId, categoryId, title: en, titleAr: ar, point,
  searchTokens: shared.buildSearchTokens({ names: [{ en, ar }], areaId, categories: [categoryId] }),
})).concat(item({
  kind: 'event', itemId: 'e1', areaId: 'katara', categoryId: 'events', title: 'Lantern Walk', titleAr: 'مسيرة الفوانيس', point: { lat: 25.3609, lng: 51.5247 },
  startsAt: NOW + 3 * DAY, endsAt: NOW + 3 * DAY + HOUR, eventStatus: 'scheduled',
  searchTokens: shared.buildSearchTokens({ names: [{ en: 'Lantern Walk', ar: 'مسيرة الفوانيس' }], areaId: 'katara', categories: ['events'] }),
}));
const seenWords = shared.wordsOf(TOWN.flatMap(({ title, titleAr }) => [title, titleAr]));

/** The same steps as useDiscoveryFeed: what was typed, then the next best thing until something is there. */
function searchTown(text, chosen) {
  const find = (query) => shared.rankItems(TOWN, context({ query }));
  const found = find(shared.readRequest(text, chosen));
  if (found.length > 0) return { found, second: { instead: [], beyond: null, later: null } };
  for (const second of shared.secondTries(text, seenWords, chosen)) {
    const next = find(second.query);
    if (next.length > 0) return { found: next, second };
  }
  return { found: [], second: null };
}

test('a search that finds nothing tries the next best thing, and can say what it changed', () => {
  for (const row of corpus.secondTries) {
    const { found, second } = searchTown(row.q);
    assert.equal(found[0]?.title ?? null, row.finds, `${row.q} finds`);
    if (row.finds) {
      assert.deepEqual(
        { instead: second.instead, beyond: second.beyond, later: second.later },
        { instead: row.instead, beyond: row.beyond ?? null, later: row.later ?? null }, row.q
      );
    }
  }
  // What was tapped stays, and only then gives way.
  assert.deepEqual(searchTown('', { categoryId: 'coffee', areaId: 'lusail' }).second.beyond, 'lusail');
  assert.equal(searchTown('starbuks', { areaId: 'west-bay' }).second.beyond, null);
});

test('a second try is typed the way it can be typed again', () => {
  for (const { q, finds } of corpus.secondTries.filter((row) => row.finds)) {
    const { second } = searchTown(q);
    if (second.instead?.length && second.instead.every(({ word }) => word)) {
      assert.equal(searchTown(second.text).found[0].title, finds, `${q} -> ${second.text}`);
    }
  }
});

test('only words that are close and long enough count as a slip', () => {
  const words = ['Starbucks', 'Karak', 'Bat'];
  const meant = (text) => shared.secondTries(text, words).flatMap(({ instead }) => instead).find(({ word }) => word)?.word ?? null;
  assert.equal(meant('strbucks'), 'Starbucks', 'a letter left out');
  assert.equal(meant('starbuck'), null, 'one instead of many is no slip');
  assert.equal(meant('satrbucks'), 'Starbucks', 'two letters swapped');
  assert.equal(meant('sterbocks'), 'Starbucks', 'two slips in a long word');
  assert.equal(meant('tarbucks'), null, 'the first letter is almost always right');
  assert.equal(meant('bot'), null, 'three letters are too few to guess');
  assert.equal(meant('xarak'), null);
});

test('the words of names are kept once, as they are written', () => {
  assert.deepEqual(shared.wordsOf(['Al Wakrah Old Souq', 'Old Souq Cafe 2022', "Barn's Cafe", null, 'مقهى الشُّرفة']), ['Wakrah', 'Souq', 'Cafe', "Barn's", 'مقهى', 'الشُّرفة']);
});

test('the same question in English and Arabic finds the same items', () => {
  for (const [english, arabic] of corpus.sameResults) {
    const find = (text) => CITY.filter((entry) => shared.matchesQuery(entry, shared.parseQuery(text))).map((entry) => entry.itemId);
    const [left, right] = [find(english), find(arabic)];
    assert.ok(left.length > 0, `${english} finds something`);
    assert.deepEqual(left, right, `${english} and ${arabic}`);
  }
});

test('a typed place is an area or a question back to the person, never a guess', () => {
  for (const { typed, area } of corpus.placeNames) {
    assert.equal(shared.findAreaByName(typed), area, typed);
  }
});

test('a place is offered while its name is typed, also when the name begins like a wish', () => {
  const offered = (typed) => {
    const name = shared.readName(typed);
    return name && name.choose(TOWN.filter(({ kind, searchTokens }) => kind === 'place' && searchTokens.includes(name.token))).map(({ title }) => title);
  };
  for (const [typed, expected] of [
    ['Quiet', ['Quiet Page Cafe']], ['quiet pa', ['Quiet Page Cafe']], ['Cafe', ['Quiet Page Cafe']], ['Starbucks West Bay', ['Starbucks']],
    ['مقهى', ['Quiet Page Cafe']], ['مشويات الخ', ['Bay Grill']], ['Harbour Walk Al Wakrah', ['Harbour Walk']], ['Nowhere Lounge', []],
  ]) {
    assert.deepEqual(offered(typed), expected, typed);
  }
  const [cafe, hall] = [item({ title: 'Quiet Page Cafe' }), item({ title: 'North Reading Hall' })];
  assert.deepEqual(shared.readName('Quiet').choose([hall, cafe]), [cafe], 'what is called so, and not what is only described so');
  assert.deepEqual(shared.readName('Quiet').choose([hall]), [hall], 'better than nothing');
  for (const area of ['Lusail', 'West Bay', 'Doha', 'الوكرة', '']) {
    assert.equal(offered(area), null, `"${area}" is an answer by itself, or not a name`);
  }
});

test('the token sent to Firestore never hides a match', () => {
  for (const text of ['late coffee in Lusail', 'tower 12 coffee', 'مكان هادئ للدراسة', 'sunset tea', 'katara', 'sweets']) {
    const query = shared.parseQuery(text);
    const token = shared.pickServerToken(query);
    const all = CITY.filter((entry) => shared.matchesQuery(entry, query));
    assert.ok(all.length > 0, `${text} finds something`);
    const afterServer = CITY.filter((entry) => !token || entry.searchTokens.includes(token)).filter((entry) => shared.matchesQuery(entry, query));
    assert.deepEqual(afterServer, all, text);
  }
});

test('names match while they are being typed', () => {
  const tokens = shared.buildSearchTokens({ names: [{ en: 'Tower 12 Coffee', ar: 'مقهى البرج' }], areaId: 'west-bay', categories: ['coffee'] });
  for (const typed of ['to', 'towe', 'Tower', 'TOWER 12', 'البرج', 'برج']) {
    assert.ok(shared.matchesQuery({ areaId: 'west-bay', searchTokens: tokens }, shared.parseQuery(typed)), typed);
  }
});

test('items stay small enough to index', () => {
  const longText = Array.from({ length: 400 }, (_, index) => `word${index}`).join(' ');
  const tokens = shared.buildSearchTokens({ names: ['Name'], texts: [longText], areaId: 'doha', categories: ['food'] });
  assert.ok(tokens.length <= shared.MAX_SEARCH_TOKENS);
  assert.ok(Math.max(...CITY.map((entry) => entry.searchTokens.length)) < 60);
});

test('every category and area is usable', () => {
  assert.equal(new Set(shared.AREAS.map((area) => area.id)).size, shared.AREAS.length);
  for (const area of shared.AREAS) {
    assert.ok(shared.isInsideMarket(area.center), area.id);
    assert.equal(shared.areaIdForPoint(area.center), area.id, `${area.id} contains its own centre`);
    assert.equal(shared.findAreaByName(area.name.en), area.id);
    assert.equal(shared.findAreaByName(area.name.ar), area.id);
  }
  for (const id of shared.CATEGORY_IDS) {
    assert.ok(shared.CATEGORY_WORDS[id].some((word) => /[\u0600-\u06ff]/.test(word)), `${id} has Arabic words`);
  }
});

test('a landmark is a point to sort by, and all of Doha is every area inside it', () => {
  const ids = new Set([...shared.AREAS, ...shared.WIDE_AREAS].map(({ id }) => id));
  for (const landmark of shared.LANDMARKS) {
    assert.ok(!ids.has(landmark.id), landmark.id);
    ids.add(landmark.id);
    assert.ok(shared.isInsideMarket(landmark.center), landmark.id);
    assert.ok(shared.areaIdsOf(landmark.id).includes(shared.areaIdForPoint(landmark.center)), `${landmark.id} asks for the area it lies in`);
    for (const name of [landmark.name.en, landmark.name.ar]) {
      assert.equal(shared.parseQuery(name).areaId, landmark.id, `${name} means ${landmark.id}`);
    }
  }
  for (const wide of shared.WIDE_AREAS) {
    assert.ok(wide.areaIds.every((id) => shared.isAreaId(id)) && wide.areaIds.length <= 30, 'Firestore takes 30 areas at once');
    assert.equal(shared.middleOf(wide.id), null);
  }
  const cafe = (itemId, lat) => item({ kind: 'place', itemId, areaId: 'old-airport', point: { lat, lng: 51.5437 }, likeCount: itemId === 'far' ? 8 : 0 });
  const query = { ...shared.parseQuery('karak in najma'), areaId: null };
  assert.deepEqual(order([cafe('far', 25.24), cafe('near', 25.272)], { query }), ['near', 'far'], 'the closest to a named landmark first, whatever else it has');
});

test('ranking is repeatable and does not depend on input order', () => {
  const items = Array.from({ length: 30 }, (_, index) => item({ itemId: `i${index}`, activityAt: NOW - (index % 4) * HOUR, likeCount: index % 5 }));
  assert.deepEqual(order(items), order([...items].reverse()));
});

test('ended and cancelled events never appear', () => {
  const event = (itemId, startsAt, endsAt, eventStatus = 'scheduled') => item({ itemId, kind: 'event', startsAt, endsAt, eventStatus });
  const items = [
    event('over', NOW - 3 * HOUR, NOW), event('cancelled', NOW + HOUR, NOW + 2 * HOUR, 'cancelled'),
    event('running', NOW - HOUR, NOW + HOUR), event('next-week', NOW + 7 * DAY, NOW + 7 * DAY + HOUR),
  ];
  assert.deepEqual(order(items), ['running', 'next-week']);
});

test('"tonight" and "this weekend" narrow events by the calendar in Qatar', () => {
  const event = (itemId, iso, hours = 2) => item({
    itemId, kind: 'event', startsAt: Date.parse(iso), endsAt: Date.parse(iso) + hours * HOUR, eventStatus: 'scheduled', searchTokens: ['c:events'],
  });
  const items = [
    event('tonight', '2026-12-22T20:00+03:00'), event('after-midnight', '2026-12-23T01:00+03:00'),
    event('thursday', '2026-12-24T20:00+03:00'), event('friday', '2026-12-25T10:00+03:00'),
    event('saturday-night', '2026-12-26T23:00+03:00'), event('sunday', '2026-12-27T10:00+03:00'),
  ];
  const find = (text) => order(items, { query: shared.parseQuery(text) }).sort();
  assert.deepEqual(find('events tonight'), ['after-midnight', 'tonight']);
  assert.deepEqual(find('فعاليات نهاية الأسبوع'), ['friday', 'saturday-night']);
});

test('nearest uses the device position and falls back without one', () => {
  const near = item({ itemId: 'near', activityAt: NOW - 10 * DAY });
  const far = item({ itemId: 'far', point: { lat: 25.6838, lng: 51.5057 } });
  const origin = { lat: 25.2867, lng: 51.5324 };
  assert.deepEqual(order([far, near], { origin }, 'nearest'), ['near', 'far']);
  assert.deepEqual(order([far, near], { origin: null }, 'nearest'), ['far', 'near']);
});

test('something you saved comes up a little earlier', () => {
  const items = [item({ itemId: 'a' }), item({ itemId: 'b' })];
  assert.deepEqual(order(items), ['a', 'b']);
  assert.deepEqual(order(items, { savedIds: new Set(['update_b']) }), ['b', 'a']);
});

test('the points that everyone can read are the points a card gets', () => {
  const { POINTS } = shared;
  const query = { ...shared.parseQuery('quiet coffee'), categories: ['coffee'] };
  const plain = { categoryId: 'food', kind: 'place', searchTokens: ['c:food'] };
  const score = (extra, more = {}) => shared.scoreItem(item({ ...plain, ...extra }), context({ query, ...more }));
  const base = score({});
  const earns = (points, extra, more) => assert.equal(score(extra, more) - base, points, JSON.stringify(extra));
  earns(POINTS.kind, { categoryId: 'coffee' });
  earns(POINTS.name, { searchTokens: ['c:food', 'w:quiet', 'w:coffee'] });
  earns(POINTS.near, {}, { origin: { lat: 25.2867, lng: 51.5324 } });
  earns(POINTS.talk, { likeCount: 500, commentCount: 500 });
  earns(POINTS.checked, { verified: true });
  earns(POINTS.sponsored, { sponsored: true });
  earns(POINTS.photo, { imageUrl: 'https://example.test/a.webp' });
  earns(POINTS.saved, { itemId: 'mine' }, { savedIds: new Set(['place_mine']) });
  const running = item({ kind: 'event', startsAt: NOW - HOUR, endsAt: NOW + HOUR, eventStatus: 'scheduled', searchTokens: [] });
  assert.equal(shared.scoreItem(running, context()), POINTS.time);
  assert.ok(Object.values(POINTS).every((points) => points <= POINTS.name), 'nothing outweighs the name someone typed');
});

test('repeats of one place sink and sponsored cards keep their distance', () => {
  const same = Array.from({ length: 3 }, (_, index) => item({ itemId: `same${index}`, placeId: 'p1', likeCount: 8 }));
  const other = item({ itemId: 'other', placeId: 'p2' });
  assert.equal(order([...same, other]).indexOf('other'), 1);

  const organic = Array.from({ length: 20 }, (_, index) => item({ itemId: `o${String(index).padStart(2, '0')}` }));
  const sponsored = Array.from({ length: 3 }, (_, index) => item({ itemId: `s${index}`, sponsored: true, likeCount: 8, verified: true }));
  const places = order([...organic, ...sponsored]).flatMap((id, index) => (id.startsWith('s') ? [index] : []));
  assert.equal(places.length, 3);
  assert.ok(places[1] - places[0] >= 8 && places[2] - places[1] >= 8, String(places));
});

test('event times mean the time in Qatar on any device', () => {
  assert.equal(shared.wallTimeToMs({ date: '2026-12-24', time: '18:00' }), Date.parse('2026-12-24T15:00:00Z'));
  assert.deepEqual(shared.msToWallTime(Date.parse('2026-12-24T21:30:00Z')), { date: '2026-12-25', time: '00:30' });
  for (const wrong of [{ date: '2026-02-30', time: '10:00' }, { date: '2026-12-24', time: '24:00' }, { date: '24/12/2026', time: '10:00' }, { date: '', time: '' }]) {
    assert.equal(shared.wallTimeToMs(wrong), null, JSON.stringify(wrong));
  }
  const { startsAt, endsAt } = shared.defaultEventWindow(NOW);
  assert.deepEqual([shared.msToWallTime(startsAt), endsAt - startsAt], [{ date: '2026-12-23', time: '18:00' }, 2 * HOUR]);
});

test('a map view opens the areas it touches, nearest first, and a pin loses its precision', () => {
  const bounds = { minLat: 25.34, maxLat: 25.38, minLng: 51.5, maxLng: 51.57 };
  assert.deepEqual(shared.areaIdsForBounds(bounds).slice(0, 2).sort(), ['katara', 'the-pearl']);
  assert.deepEqual(shared.areaIdsForBounds({ minLat: 10, maxLat: 11, minLng: 10, maxLng: 11 }), [shared.OTHER_AREA_ID]);
  assert.equal(shared.areaIdsForBounds(bounds).at(-1), shared.OTHER_AREA_ID, 'what lies between the named areas is asked for too');
  assert.deepEqual(shared.coarsenPin({ lat: 25.286749, lng: 51.532449 }), { lat: 25.287, lng: 51.532 });
  assert.equal(shared.areaIdForPoint({ lat: 24.9, lng: 51.1 }), shared.OTHER_AREA_ID);
});

test('any part of a query can be taken away and the rest stays as typed', () => {
  const rows = [
    ['coffee in Lusail', { type: 'area', id: 'lusail' }, 'coffee'],
    ['مقهى هادئ في لوسيل', { type: 'quality', id: 'quiet' }, 'مقهى في لوسيل'],
    ['مقهى هادئ في لوسيل', { type: 'area', id: 'lusail' }, 'مقهى هادئ'],
    ['a quiet place to study', { type: 'category', id: 'study' }, 'quiet'],
    ['Quiet Cafés near me', { type: 'nearMe' }, 'Quiet Cafés'],
    ['فعاليات نهاية الأسبوع', { type: 'when', id: 'weekend' }, 'فعاليات'],
    ['Tower 12', { type: 'nearMe' }, 'Tower 12'],
  ];
  for (const [query, part, left] of rows) {
    assert.equal(shared.withoutPart(query, part), left, `${query} without ${part.id ?? part.type}`);
  }
});

test('an item says what it is good for in either language', () => {
  const tokens = (texts) => shared.buildSearchTokens({ names: ['Somewhere'], texts, areaId: 'doha', categories: ['coffee'] });
  assert.deepEqual(shared.getQualities(tokens(['Long tables, soft light and plenty of sockets.', 'quiet', 'wifi'])), ['quiet', 'wifi', 'power']);
  assert.deepEqual(shared.getQualities(tokens(['طاولات طويلة ومقابس كثيرة، والمكان هادئ'])), ['quiet', 'power']);
});

test('event times read the way people say them', () => {
  const at = (text) => Date.parse(`${text}+03:00`);
  const say = (start, end, language) => {
    const { day, time } = shared.describeEventTime({ startsAt: at(start), endsAt: at(end) }, NOW, language);
    return `${day}, ${time}`;
  };
  assert.equal(say('2026-12-22T20:00', '2026-12-22T22:00', 'en'), 'Tonight, 8:00 to 10:00 PM');
  assert.equal(say('2026-12-22T20:00', '2026-12-22T22:00', 'ar'), 'الليلة, من 8:00 إلى 10:00 مساءً');
  assert.equal(say('2026-12-23T11:00', '2026-12-23T14:00', 'en'), 'Tomorrow, 11:00 AM to 2:00 PM');
  assert.equal(say('2026-12-24T18:00', '2026-12-25T01:00', 'en'), 'Thursday, 6:00 PM to 1:00 AM');
  assert.equal(say('2026-12-29T18:00', '2026-12-29T20:00', 'en'), '29 December, 6:00 to 8:00 PM');
  assert.equal(say('2026-12-22T17:00', '2026-12-22T19:00', 'en'), 'Now, until 7:00 PM');
  assert.equal(say('2026-12-20T10:00', '2026-12-26T22:00', 'en'), 'Now, until 26 December');
  assert.equal(say('2026-12-30T10:00', '2027-01-02T22:00', 'en'), '30 December to 2 January, from 10:00 AM');
  assert.deepEqual(shared.getDayTile(at('2026-12-24T18:00'), 'en'), { weekday: 'Thu', day: '24' });
  assert.deepEqual(shared.getDayTile(at('2026-12-24T18:00'), 'ar'), { weekday: 'الخميس', day: '24' });
  assert.equal(shared.formatPastDate(at('2026-02-03T10:00'), NOW, 'en'), '3 February');
  assert.equal(shared.formatPastDate(at('2025-12-24T10:00'), NOW, 'ar'), '24 ديسمبر 2025', 'last year is said');
  // 23:30 in London on the 23rd is already the 24th in Qatar.
  assert.equal(shared.formatDate(Date.parse('2026-12-23T23:30:00Z'), 'en'), '24 December');
});

test('the light follows the sun in Doha, summer and winter', () => {
  const light = (text) => shared.daylightAt(Date.parse(`${text}+03:00`));
  // Sunrise and sunset in Doha: 06:17 and 16:49 on 22 December, 04:44 and 18:28 on 21 June.
  const rows = [
    ['2026-12-22T03:00', 'night'], ['2026-12-22T06:17', 'dawn'], ['2026-12-22T12:00', 'day'],
    ['2026-12-22T16:49', 'dusk'], ['2026-12-22T18:30', 'night'],
    ['2026-06-21T04:44', 'dawn'], ['2026-06-21T06:17', 'day'], ['2026-06-21T16:49', 'day'],
    ['2026-06-21T18:28', 'dusk'], ['2026-06-21T20:00', 'night'],
  ];
  for (const [when, expected] of rows) {
    assert.equal(light(when), expected, when);
  }
});

test('use adds up by day, language and platform, and days without visits stay visible', () => {
  const shards = [
    { day: '2026-12-21', counts: { web_ar: { visit: 3, results: 2 }, ios_en: { visit: 1, opened: 1 } } },
    { day: '2026-12-21', counts: { web_ar: { visit: 2 } } },
    { day: '2026-12-01', counts: { web_en: { visit: 99 } } },
  ];
  const { total, days, visitsBy } = shared.sumUsage(shards, ['2026-12-20', '2026-12-21']);
  assert.deepEqual(days, [{ day: '2026-12-20', visits: 0 }, { day: '2026-12-21', visits: 6 }]);
  assert.deepEqual([total.visit, total.results, total.opened, total.crashed], [6, 2, 1, 0]);
  assert.deepEqual(visitsBy, { platform: { web: 5, ios: 1, android: 0 }, language: { en: 1, ar: 5 } });
});

test('a goal is missed only when that is sure, and never because of a few visits', () => {
  const counts = (extra) => ({ ...Object.fromEntries(shared.HAPPENINGS.map((name) => [name, 0])), ...extra });
  const nothing = (found, searched) => shared.checkGoal('foundNothing', counts({ searched, foundNothing: found }));
  assert.equal(nothing(9, 20), null, 'nine of twenty can be chance');
  assert.equal(nothing(24, 120).isBad, false, '20% of 120 can really be 15%');
  assert.equal(nothing(200, 1000).isBad, true);
  assert.equal(nothing(50, 1000).isBad, false);
  assert.equal(shared.checkGoal('acted', counts({ results: 1000, acted: 100 })).isBad, true, 'too few is as bad as too many');
  for (const { count, of } of Object.values(shared.GOALS)) {
    assert.ok(shared.HAPPENINGS.includes(count) && shared.HAPPENINGS.includes(of));
  }
});

test('what people look for and we do not have is counted by kind, never by words', () => {
  assert.deepEqual(shared.findWanted('shopping malls near lusail'), ['mall']);
  assert.deepEqual(shared.findWanted('فندق في الدوحة'), ['hotel']);
  assert.deepEqual(shared.findWanted('الصيدلية'), ['health']);
  for (const other of ['small table', 'Marina Roasters', 'قهوة هادئة', '']) {
    assert.deepEqual(shared.findWanted(other), [], other);
  }
});

test('an older version is recognised by its numbers, not by its letters', () => {
  for (const [release, than, expected] of [
    ['1.9.2', '1.10.0', true], ['1.10.0', '1.9.2', false], ['1.0.0+ab12cd3', '1.0.0', false], ['1.0.0+ab12cd3.changed', '1.0.1', true], ['2.0', '1.9.9', false], ['1.2', '1.2.1', true],
  ]) {
    assert.equal(shared.isOlderRelease(release, than), expected, `${release} < ${than}`);
  }
});

test('a share says how sure it is, and says nothing about a few visits', () => {
  assert.equal(shared.shareOf(35, 99), null);
  const { share, low, high } = shared.shareOf(35, 100);
  // Wilson score interval for 35 of 100, worked out by hand.
  assert.deepEqual([share, Number(low.toFixed(3)), Number(high.toFixed(3))], [0.35, 0.264, 0.447]);
  assert.deepEqual([shared.shareOf(0, 200).low, shared.shareOf(200, 200).high], [0, 1]);
});
