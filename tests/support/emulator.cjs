/**
 * Shared setup for the emulator suites. Everything runs against the project id "demo-app".
 * Firebase treats any "demo-" project as fake, so these tests cannot reach a real one.
 */
const path = require('node:path');

const PROJECT_ID = 'demo-app';
const REGION = 'me-central1';
const BUCKET = `${PROJECT_ID}.appspot.com`;

// The settings the emulated functions run with, for tests that call backend code directly.
process.loadEnvFile(path.join(__dirname, '..', '..', 'functions', `.env.${PROJECT_ID}`));
process.env.GCLOUD_PROJECT = PROJECT_ID;
process.env.FIREBASE_CONFIG ??= JSON.stringify({ projectId: PROJECT_ID, storageBucket: BUCKET });
process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099';
process.env.FIREBASE_STORAGE_EMULATOR_HOST ??= '127.0.0.1:9199';

const { deleteApp, initializeApp } = require('firebase/app');
const { connectAuthEmulator, getAuth, signInWithEmailAndPassword } = require('firebase/auth');
const { connectFirestoreEmulator, getFirestore, setLogLevel } = require('firebase/firestore');
const { connectFunctionsEmulator, getFunctions, httpsCallable } = require('firebase/functions');
const { connectStorageEmulator, getStorage } = require('firebase/storage');

const store = require('../../functions/src/store.js');
const { getAuth: getAdminAuth } = require('../../functions/node_modules/firebase-admin/lib/auth');

// A refused read is an expected result here, not something to print.
setLogLevel('silent');

const PASSWORD = 'local-only';
const openApps = [];
let nextId = 0;

function uniqueId(prefix = 'id') {
  nextId += 1;
  return `${prefix}${Date.now().toString(36)}${nextId}`;
}

function newRequestId() {
  return uniqueId('request_').padEnd(24, '0');
}

function connect(name) {
  const app = initializeApp({ apiKey: 'demo', projectId: PROJECT_ID, appId: 'demo', storageBucket: BUCKET }, name);
  const [host, port] = process.env.FIRESTORE_EMULATOR_HOST.split(':');
  const auth = getAuth(app);
  const db = getFirestore(app);
  const functions = getFunctions(app, REGION);
  connectAuthEmulator(auth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`, { disableWarnings: true });
  connectFirestoreEmulator(db, host, Number(port));
  connectFunctionsEmulator(functions, host, 5001);
  const storage = getStorage(app);
  connectStorageEmulator(storage, host, 9199);
  openApps.push(app);
  return {
    auth,
    db,
    storage,
    call: async (fn, data = {}) => (await httpsCallable(functions, fn)(data)).data,
  };
}

/** A visitor who never signed in. */
function guest() {
  return connect(uniqueId('guest'));
}

/**
 * A real account in the Auth emulator with a real ID token, calling over HTTP like the app does.
 * `account` overrides fields on the stored user document, for example { role: 'moderator' }.
 */
async function member({ verified = true, terms = true, bootstrap = true, username, account } = {}) {
  const email = `${uniqueId('user')}@example.test`;
  const created = await getAdminAuth().createUser({ email, password: PASSWORD, emailVerified: verified });
  const client = connect(created.uid);
  await signInWithEmailAndPassword(client.auth, email, PASSWORD);

  if (bootstrap) {
    await client.call('bootstrapAccount', {
      ...(username ? { username } : {}),
      ...(terms ? { acceptTermsVersion: 1 } : {}),
    });
    if (account) {
      await store.refs.user(created.uid).update(account);
    }
  }
  return { ...client, uid: created.uid, email };
}

async function organizer({ planLevel = 'organization_basic', planStatus = 'active', verified = true } = {}) {
  const person = await member({ account: { role: 'organization' } });
  const now = store.Timestamp.now();
  await store.refs.organization(person.uid).set({
    name: 'Test Organizer',
    ownerUserId: person.uid,
    memberIds: [person.uid],
    verified,
    planLevel,
    planStatus,
    activeEvents: {},
    createdAt: now,
    updatedAt: now,
  });
  await store.refs.user(person.uid).update({ organizationId: person.uid });
  return person;
}

/** Runs a call that must be refused and returns why: { reason, field, code }. */
async function refusal(promise) {
  try {
    await promise;
  } catch (error) {
    return { code: error.code, ...(error.details ?? {}) };
  }
  throw new Error('Expected the call to be refused, but it succeeded.');
}

async function read(path) {
  const snapshot = await store.db.doc(path).get();
  return snapshot.exists ? snapshot.data() : null;
}

/** Waits for background work to finish. Fails with the label when it does not. */
async function eventually(label, check, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = await check();
    if (value) {
      return value;
    }
    if (Date.now() > deadline) {
      throw new Error(`Timed out waiting for: ${label}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
}

async function clearFirestore() {
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJECT_ID}`;
  await fetch(`${base}/databases/(default)/documents`, { method: 'DELETE' });
}

async function closeAll() {
  await Promise.all(openApps.splice(0).map((app) => deleteApp(app)));
}

module.exports = {
  ...store,
  PASSWORD,
  PROJECT_ID,
  clearFirestore,
  closeAll,
  eventually,
  getAdminAuth,
  guest,
  member,
  newRequestId,
  organizer,
  read,
  refusal,
  uniqueId,
};
