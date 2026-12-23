#!/usr/bin/env node
/**
 * Builds every public copy again from its source. For when it changed what a copy holds or how search
 * tokens are made, and after a backup was restored. The nightly job does the same, but only for what
 * changed in the last two days.
 *
 *   npm run rebuild                                                      count what differs in the emulators
 *   npm run rebuild -- --apply                                           put it right
 *   npm run rebuild -- --project my-staging                              count what differs in a real project
 *   npm run rebuild -- --project my-staging --apply --confirm my-staging
 *
 * People can use the app meanwhile: every copy is compared and written in one transaction. It can be
 * stopped and repeated.
 */
const { readTarget } = require('./target.cjs');

/** After a change to the tokens every copy differs, and nobody reads ten thousand lines. */
const SHOWN = 20;

async function main() {
  const { project, apply } = readTarget(process.argv.slice(2));
  const { db, eachDocument } = require('../functions/src/store.js');
  const { SOURCES, repairComment, repairItem, rollUpWords } = require('../functions/src/maintenance.js');
  const count = { looked: 0, wrong: 0 };
  const look = async (repair, ...ids) => {
    count.looked += 1;
    if (await repair(...ids, { isTrial: !apply })) {
      count.wrong += 1;
      if (count.wrong <= SHOWN) console.log(`~ ${ids.join('/')}`);
      if (count.wrong === SHOWN + 1) console.log('~ and more');
    }
  };

  // Comments first: an update carries the number of its public ones.
  await eachDocument(db.collectionGroup('comments').orderBy('__name__'), async ({ ref }) => {
    if (ref.path.startsWith('posts/')) await look(repairComment, ref.parent.parent.id, ref.id);
  });
  for (const [kind, sourceOf] of Object.entries(SOURCES)) {
    await eachDocument(sourceOf('any').parent.orderBy('__name__'), ({ id }) => look(repairItem, kind, id));
  }
  // What is public and has no source at all any more.
  await eachDocument(db.collection('discoverableItems').orderBy('__name__'), async (item) => {
    const { kind, itemId } = item.data();
    if (!(await SOURCES[kind](itemId).get()).exists) await look(repairItem, kind, itemId);
  });
  if (apply) await rollUpWords(Date.now());
  console.log(`${project}: ${count.wrong} of ${count.looked} public copies ${apply ? 'put right.' : 'differ. Nothing was written. Add --apply to put them right.'}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
