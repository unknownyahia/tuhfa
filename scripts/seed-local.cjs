#!/usr/bin/env node
/**
 * Fills the local emulators with a small invented town: places, people, updates and events (sample-town.cjs).
 *
 *   npm run local            starts the emulators and runs this
 *   npm run local:seed       runs it again: clears the emulators first
 *
 * Every account has the password "local-only".
 */
const fs = require('node:fs');
const path = require('node:path');

const PROJECT_ID = 'demo-app';
const PASSWORD = 'local-only';

process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099';
process.env.GCLOUD_PROJECT = PROJECT_ID;
process.env.FIREBASE_CONFIG ??= JSON.stringify({ projectId: PROJECT_ID, storageBucket: `${PROJECT_ID}.appspot.com` });
process.env.FIREBASE_STORAGE_EMULATOR_HOST ??= '127.0.0.1:9199';
process.loadEnvFile(path.join(__dirname, '..', 'functions', `.env.${PROJECT_ID}`));

const { getAuth } = require('../functions/node_modules/firebase-admin/lib/auth');
const { getStorage } = require('../functions/node_modules/firebase-admin/lib/storage');
const { fillTown, sample } = require('./sample-town.cjs');

async function clear() {
  const drop = async (url) => {
    const response = await fetch(url, { method: 'DELETE' });
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  };
  await drop(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`);
  await drop(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/${PROJECT_ID}/accounts`);
}

async function seed({ nowMs = Date.now(), log = console.log } = {}) {
  await clear();
  await fillTown({
    nowMs,
    createPerson: async (email) => (await getAuth().createUser({ email, password: PASSWORD, emailVerified: true })).uid,
    sendPhoto: (drawing, to) =>
      getStorage().bucket().file(to).save(fs.readFileSync(path.join(__dirname, '..', 'mobile', 'assets', 'art', `${drawing}.webp`)), { contentType: 'image/webp', resumable: false }),
  });
  log(`Seeded ${sample.places.length} places, ${sample.updates.length} updates, ${sample.events.length} events.`);
  log(`Sign in with ${sample.people.map((person) => person.email).join(', ')}. Password: ${PASSWORD}`);
}

if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch((error) => {
      const down = /ECONNREFUSED|fetch failed/.test(`${error.message} ${error.cause?.code ?? ''}`);
      console.error(down ? 'The emulators are not running. Start them with: npm run local' : error);
      process.exit(1);
    });
}

module.exports = { seed };
