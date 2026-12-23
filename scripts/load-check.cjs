#!/usr/bin/env node
/**
 * Visits the backend the way guests do, many at once, and says what it cost and how long it took.
 *
 *   npm run load                                                   the local emulators
 *   npm run load -- --items 10000                                  first adds that many invented items
 *   npm run load -- --project staging --visits 200 --at-once 25    a real project. Costs real reads.
 *
 * The emulators say how many documents a visit reads, which is what Firestore charges for. They
 * have no indexes, so how long it takes only means something on a real project, from a computer
 * in Qatar.
 * The queries are those of mobile/src/features/discovery/discoveryRepository.ts.
 */
const fs = require('node:fs');
const path = require('node:path');
const { deleteApp, initializeApp } = require('firebase/app');
const { collection, connectFirestoreEmulator, doc, getDocFromServer, getDocsFromServer, getFirestore, limit, orderBy, query, where } = require('firebase/firestore');

const shared = require('../functions/shared');

const root = path.resolve(__dirname, '..');
const LIMITS = { update: 30, place: 30, event: 20 };
const TARGET = { median: 100, p95: 150 };

function parseArgs(argv) {
  const value = (flag, fallback) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : fallback);
  const project = value('--project', 'local');
  const args = { project, visits: Number(value('--visits', 60)), atOnce: Number(value('--at-once', project === 'local' ? 3 : 25)), items: Number(value('--items', 0)) };
  if (![args.visits, args.atOnce, args.items].every((number) => Number.isInteger(number) && number >= 0) || args.visits < 1 || args.atOnce < 1) {
    throw new Error('Example: npm run load -- --visits 200 --at-once 25');
  }
  if (args.project !== 'local' && args.items > 0) {
    throw new Error('--items only works with the emulators. Invented items do not belong in a real project.');
  }
  return args;
}

/** Invented updates and places, spread over all areas and categories. Emulators only. */
async function addItems(count) {
  process.env.GCLOUD_PROJECT = 'demo-app';
  process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080';
  const { Timestamp, db, refs } = require('../functions/src/store.js');
  const { buildPlaceItem, buildUpdateItem } = require('../functions/src/publicItems.js');
  const nowMs = Date.now();
  const areas = shared.AREAS;
  for (let start = 0; start < count; start += 400) {
    const batch = db.batch();
    for (let index = start; index < Math.min(count, start + 400); index += 1) {
      const [area, categoryId] = [areas[index % areas.length], shared.CATEGORY_IDS[index % shared.CATEGORY_IDS.length]];
      const at = Timestamp.fromMillis(nowMs - index * 60_000);
      const common = { areaId: area.id, point: area.center, categoryId, state: 'published', createdAt: at, updatedAt: at };
      if (index % 5 === 0) {
        const place = { ...common, name: { en: `Load place ${index}`, ar: `مكان ${index}` }, extraCategoryIds: [], tags: [], summary: null, imageUrl: null, linkUrl: null, verifiedAt: at };
        batch.set(refs.item('place', `load${index}`), buildPlaceItem(`load${index}`, place));
      } else {
        const post = { ...common, title: `Load update ${index}`, text: 'Invented for a load check.', userId: 'load', placeId: null, precision: 'area', publishedAt: at };
        batch.set(refs.item('update', `load${index}`), buildUpdateItem(`load${index}`, post, { authorName: 'Load' }));
      }
    }
    await batch.commit();
  }
  console.log(`Added ${count} invented items.`);
}

/** One guest with an empty phone: Home, sometimes a filter, often one page. */
async function visit(env, number) {
  const app = initializeApp(env.firebase, `visit-${number}`);
  const db = getFirestore(app);
  if (env.emulatorHost) {
    connectFirestoreEmulator(db, env.emulatorHost, 8080);
  }
  const items = collection(db, 'discoverableItems');
  let reads = 0;
  const many = async (...constraints) => {
    const found = await getDocsFromServer(query(...constraints));
    // An empty answer is charged as one read.
    reads += Math.max(1, found.size);
    return found.docs.map((entry) => entry.data());
  };
  const one = async (...where_) => {
    reads += 1;
    return (await getDocFromServer(doc(db, ...where_))).data();
  };
  const feed = (...filter) =>
    Promise.all([
      many(items, where('kind', '==', 'update'), ...filter, orderBy('activityAt', 'desc'), limit(LIMITS.update)),
      many(items, where('kind', '==', 'place'), ...filter, orderBy('activityAt', 'desc'), limit(LIMITS.place)),
      many(items, where('kind', '==', 'event'), ...filter, where('endsAt', '>', new Date()), orderBy('endsAt', 'asc'), limit(LIMITS.event)),
    ]);

  try {
    const startedAt = performance.now();
    const [[updates, places]] = await Promise.all([feed(), one('config', 'public')]);
    const firstListMs = performance.now() - startedAt;

    if (number % 5 < 2) {
      const area = shared.AREAS[number % shared.AREAS.length];
      const category = shared.CATEGORY_IDS[number % shared.CATEGORY_IDS.length];
      await feed(where('areaId', '==', area.id), where('searchTokens', 'array-contains', `c:${category}`));
    }
    const opened = number % 5 < 3 ? (number % 2 === 0 ? places : updates)[number % 10] : null;
    if (opened) {
      const id = `${opened.kind}_${opened.itemId}`;
      await Promise.all([
        one('discoverableItems', id),
        opened.kind === 'place'
          ? many(items, where('kind', '==', 'update'), where('placeId', '==', opened.itemId), orderBy('activityAt', 'desc'), limit(5))
          : many(collection(db, 'discoverableItems', id, 'comments'), orderBy('createdAt', 'desc'), limit(50)),
        opened.placeId ? one('discoverableItems', `place_${opened.placeId}`) : null,
      ]);
    }
    return { reads, firstListMs };
  } catch (error) {
    return { error: error.code ?? error.message };
  } finally {
    await deleteApp(app);
  }
}

const at = (sorted, share) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))];

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const env = JSON.parse(fs.readFileSync(path.join(root, 'mobile', 'env', `${args.project}.json`), 'utf8'));
  if (JSON.stringify(env).includes('"TODO"')) {
    throw new Error(`mobile/env/${args.project}.json still has TODO in it.`);
  }
  if (args.items > 0) {
    await addItems(args.items);
  }
  console.log(`${args.visits} visits to ${env.firebase.projectId}, ${args.atOnce} at once.`);

  const results = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: args.atOnce }, async () => {
      while (next < args.visits) {
        const number = next;
        next += 1;
        results.push(await visit(env, number));
      }
    })
  );

  const good = results.filter((result) => !result.error);
  const reads = good.map((result) => result.reads).sort((a, b) => a - b);
  const times = good.map((result) => result.firstListMs).sort((a, b) => a - b);
  const failures = results.filter((result) => result.error);
  if (good.length > 0) {
    console.log(`Documents read in a visit: half need ${at(reads, 0.5)} or fewer, 95% need ${at(reads, 0.95)} or fewer, the most is ${reads.at(-1)}.`);
    console.log(`First list: half within ${Math.round(at(times, 0.5))} ms, 95% within ${Math.round(at(times, 0.95))} ms${env.emulatorHost ? ' (emulators, so only a sign that it works)' : ''}.`);
  }
  console.log(`Failed: ${failures.length} of ${results.length}${failures.length > 0 ? ` (${[...new Set(failures.map(({ error }) => error))].join(', ')})` : ''}.`);
  const isGood = failures.length === 0 && at(reads, 0.5) <= TARGET.median && at(reads, 0.95) <= TARGET.p95;
  console.log(isGood ? 'Within the targets of docs/PRODUCTION_ROADMAP.md.' : `Outside the targets: ${TARGET.median} reads for half, ${TARGET.p95} for 95%, no failures.`);
  return isGood ? 0 : 1;
}

main()
  .then((code) => process.exit(code))
  .catch((error) => {
    console.error(/ECONNREFUSED/.test(error.message) ? 'The emulators are not running. Start them with: npm run local' : error.message);
    process.exit(1);
  });
