/**
 * How well the search finds real places, asked by nobody who wrote it.
 *
 * tests/fixtures/places-in-qatar.csv holds 4,064 real cafes, restaurants, parks and museums from an
 * open map. The questions are made from their names by rules, not chosen by hand: the name, its first
 * words, the name with one slip of the finger, and "a kind of place in an area". Half of the places
 * are marked `learn`: look at those to improve the search. The other half, `judge`, asks the questions.
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const shared = require('../../functions/shared');

const FILE = path.join(__dirname, '..', '..', 'tests', 'fixtures', 'places-in-qatar.csv');
const questions = require('../../tests/fixtures/search-questions.json');
const DAY = 24 * 60 * 60_000;
const NOW = Date.UTC(2026, 11, 23, 9);
/** What the app asks for at most, and what someone sees without scrolling far. */
const PAGE = 30;
const FIRST = 5;
/** How many places "Where is this?" offers. The same as in usePlaceField. */
const OFFERED = 4;
/** How many places the app has at launch, and after a good year. */
const AT_LAUNCH = 100;
const AFTER_A_YEAR = 300;

/** The version before 23 December 2026 has no wide areas. */
const areaIdsOf = shared.areaIdsOf ?? ((areaId) => [areaId]);

/** The same numbers on every computer and every day. */
const random = (seed) => {
  let count = 0;
  return () => crypto.createHash('sha256').update(`${seed}:${(count += 1)}`).digest().readUInt32BE(0) / 2 ** 32;
};

const readLines = () => fs.readFileSync(FILE, 'utf8').trim().split('\n').slice(1).map((line) => line.split(','));

/** How many names are asked for, in each language. A share says little without them. */
function namesAsked(half = 'judge') {
  const names = readLines().filter((line) => line[0] === half);
  return { en: names.filter(([, , , , en]) => en).length, ar: names.filter(([, , , , , ar]) => ar).length };
}

function readPlaces() {
  return readLines().map(([half, category, lat, lng, en, ar], index) => {
    const point = { lat: Number(lat), lng: Number(lng) };
    const areaId = shared.areaIdForPoint(point);
    return {
      half,
      category,
      en,
      ar,
      item: {
        kind: 'place', itemId: String(index), placeId: String(index), areaId, categoryId: category, title: en || ar, titleAr: ar || null, point,
        startsAt: null, endsAt: null, eventStatus: null, likeCount: 0, commentCount: 0, sponsored: false, verified: true, imageUrl: null, activityAt: NOW - DAY,
        searchTokens: shared.buildSearchTokens({ names: [{ en, ar }], texts: [], areaId, categories: [category] }),
      },
    };
  });
}

/** What the server would send, then what the device makes of it. The same steps as useDiscoveryFeed. */
function ask(items, query) {
  const token = shared.pickServerToken(query);
  const page = items.filter((item) => (!query.areaId || areaIdsOf(query.areaId).includes(item.areaId)) && (!token || item.searchTokens.includes(token))).slice(0, PAGE);
  return shared.rankItems(page, { nowMs: NOW, origin: null, query });
}

function search(items, text) {
  const first = ask(items, shared.parseQuery(text));
  if (first.length > 0 || !shared.secondTries) return { found: first, tries: 0 };
  // The words of all names are one small document that the app reads when a search finds nothing.
  const heard = shared.wordsOf(items.flatMap(({ title, titleAr }) => [title, titleAr]));
  let tries = 0;
  for (const next of shared.secondTries(text, heard)) {
    tries += 1;
    const found = ask(items, next.query);
    if (found.length > 0) return { found, tries };
  }
  return { found: [], tries };
}

/** What "Where is this?" offers for a name that is being typed. The same steps as usePlaceField. */
function offer(items, text) {
  const name = shared.readName(text);
  return name ? name.choose(items.filter((item) => item.searchTokens.includes(name.token)).slice(0, PAGE)).slice(0, OFFERED) : [];
}

/** One slip in the longest word: a letter left out, doubled, swapped with the next one, or wrong. */
function slip(text, next) {
  const words = text.split(' ');
  const at = words.reduce((best, word, index) => (word.length > words[best].length ? index : best), 0);
  const word = words[at];
  if (word.length < 5) return null;
  const place = 1 + Math.floor(next() * (word.length - 2));
  const letters = /[\u0600-\u06ff]/.test(word) ? 'ابتجحدرسعفقكلمنهوي' : 'abcdefghilmnoprstuy';
  const wrong = letters[Math.floor(next() * letters.length)];
  const ways = [
    word.slice(0, place) + word.slice(place + 1),
    word.slice(0, place) + word[place] + word.slice(place),
    word.slice(0, place) + word[place + 1] + word[place] + word.slice(place + 2),
    word.slice(0, place) + wrong + word.slice(place + 1),
  ];
  const changed = ways[Math.floor(next() * ways.length)];
  return changed === word ? null : [...words.slice(0, at), changed, ...words.slice(at + 1)].join(' ');
}

const share = (count, of) => ({ count, of, share: of === 0 ? null : count / of });

const isSameName = (one, other) => shared.normalizeText(one.title) === shared.normalizeText(other.title);

const firstWords = (text) => text.split(' ').slice(0, 2).join(' ');
const findFirst = (items, text) => search(items, text).found.slice(0, FIRST);

/** People look for one place they know. It should be among the first five. */
function knownPlaces(places, change, half, look = findFirst) {
  const result = { en: [0, 0], ar: [0, 0] };
  const next = random('launch');
  const judges = places.filter((place) => place.half === half);
  const others = [...places].sort(() => next() - 0.5);
  judges.forEach((place, index) => {
    // A new small town for each question: this place and others by chance.
    const start = (index * 37) % (others.length - AT_LAUNCH);
    const items = [place, ...others.slice(start, start + AT_LAUNCH - 1).filter((other) => other !== place)].map(({ item }) => item).sort((a, b) => (a.itemId < b.itemId ? -1 : 1));
    for (const language of ['en', 'ar']) {
      const text = place[language] ? change(place[language].toLowerCase(), random(place[language])) : null;
      if (!text) continue;
      result[language][1] += 1;
      // Chains have many places with one name. Any of them is what was asked for.
      if (look(items, text).some((item) => isSameName(item, place.item))) result[language][0] += 1;
    }
  });
  return { en: share(...result.en), ar: share(...result.ar) };
}

/**
 * "karak in Al Sadd": how many of the first five are that kind of place, and really there. The areas are
 * official neighbourhoods with their own middle, so that the app's idea of an area is not its own judge.
 */
function kindsInAreas(places, change, half) {
  const next = random('a year');
  const towns = Array.from({ length: 8 }, () =>
    places.map(({ item }) => ({ item, at: next() })).sort((a, b) => a.at - b.at).slice(0, AFTER_A_YEAR).map(({ item }) => item)
  );
  let turn = 0;
  const result = {};
  for (const language of ['en', 'ar']) {
    let [right, asked] = [0, 0];
    for (const [category, words] of Object.entries(questions.words[half][language])) {
      for (const area of questions.areas) {
        const isRight = (item) => item.categoryId === category && shared.distanceKm(item.point, area) <= area.km;
        for (const word of words) {
          const items = towns[(turn += 1) % towns.length];
          const possible = Math.min(FIRST, items.filter(isRight).length);
          if (possible === 0) continue;
          const text = change(`${word} ${language === 'en' ? 'in' : 'في'} ${area[language].toLowerCase()}`, random(`${word}${area.en}`));
          if (!text) continue;
          asked += 1;
          right += search(items, text).found.slice(0, FIRST).filter(isRight).length / possible;
        }
      }
    }
    result[language] = share(right, asked);
  }
  return result;
}

/** Real places the app can name an area for. Elsewhere "near me" and the list of areas are blind. */
function placesInAreas(places, half) {
  const judges = places.filter((place) => place.half === half);
  return share(judges.filter(({ item }) => item.areaId !== shared.OTHER_AREA_ID).length, judges.length);
}

function measureSearch(half = 'judge') {
  const places = readPlaces();
  const same = (text) => text;
  return {
    name: knownPlaces(places, same, half),
    start: knownPlaces(places, firstWords, half),
    slip: knownPlaces(places, slip, half),
    offered: knownPlaces(places, firstWords, half, offer),
    kind: kindsInAreas(places, same, half),
    kindSlip: kindsInAreas(places, slip, half),
    areas: placesInAreas(places, half),
  };
}

module.exports = { measureSearch, namesAsked, readPlaces, search, slip };

if (require.main === module) {
  // node scripts/measure/search.cjs learn    asks the half that may be looked at
  const { areas, ...questions } = measureSearch(process.argv[2]);
  const show = ({ count, of, share: part }) => (of === 0 ? 'none' : `${(part * 100).toFixed(1)}% (${Math.round(count)} of ${of})`);
  console.table(Object.fromEntries(Object.entries(questions).map(([name, by]) => [name, { English: show(by.en), Arabic: show(by.ar) }])));
  console.log(`In a named area: ${show(areas)}`);
}
