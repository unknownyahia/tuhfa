#!/usr/bin/env node
/**
 * Makes the first admin of a project. After that, admins give roles to others on the staff page.
 *
 *   npm run admin -- --email you@example.com                                       local emulator
 *   npm run admin -- --email you@example.com --project my-staging --confirm my-staging
 *
 * The person must have signed in once, so that the account exists.
 *
 * Credentials: FIRESTORE_EMULATOR_HOST for the emulator, otherwise
 * `gcloud auth application-default login` with access to the project.
 */
const LOCAL = 'demo-app';

async function main(argv) {
  const value = (flag) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : null);
  const [email, project] = [value('--email'), value('--project') ?? LOCAL];
  if (!email) throw new Error('Whose account? Add: --email you@example.com');
  if (project === LOCAL) {
    process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080';
    process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099';
  } else if (value('--confirm') !== project) {
    throw new Error(`This changes who controls "${project}". To go ahead, add: --confirm ${project}`);
  }
  process.env.GCLOUD_PROJECT = project;
  process.env.GOOGLE_CLOUD_PROJECT = project;

  const { getAuth } = require('../functions/node_modules/firebase-admin/lib/auth');
  const { Timestamp, db, logDecision, refs } = require('../functions/src/store.js');
  const { uid } = await getAuth().getUserByEmail(email).catch((error) => {
    throw error.code === 'auth/user-not-found' ? new Error(`${email} has no account in ${project}. Sign up in the app first.`) : error;
  });
  const account = await refs.user(uid).get();
  if (!account.exists) throw new Error(`${email} signed up but never opened the app. Sign in once, then run this again.`);

  await db.runTransaction(async (transaction) => {
    transaction.update(account.ref, { role: 'admin', updatedAt: Timestamp.now() });
    logDecision(transaction, { uid: 'scripts/make-admin', username: 'scripts/make-admin' }, {
      action: 'set_role', targetType: 'user', targetId: uid, targetUserId: uid, targetPreview: account.get('username') ?? '',
      before: account.get('role'), after: 'admin', reason: 'First admin', nowMs: Date.now(),
    });
  });
  console.log(`${email} is an admin of ${project}.`);
}

main(process.argv.slice(2))
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
