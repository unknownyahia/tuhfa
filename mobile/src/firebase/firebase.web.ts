import { getApp, getApps, initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { browserLocalPersistence, getAuth, initializeAuth } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';

import { env } from '../config/env';
import { connectEmulators } from './emulators';

const app = getApps().length > 0 ? getApp() : initializeApp(env.firebase);

if (env.appCheckSiteKey) {
  // Before the first request, so that every request carries the proof. docs/TASKS.md, S-04.
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(env.appCheckSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
}

function createAuth() {
  try {
    return initializeAuth(app, {
      persistence: browserLocalPersistence,
    });
  } catch {
    return getAuth(app);
  }
}

export const auth = createAuth();
export const db = initializeFirestore(app, {
  // Keeps what was already loaded readable without a connection, across tabs.
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
export const functions = getFunctions(app, env.functionsRegion);

export const { emulatorHost } = env;
connectEmulators({ auth, db, functions }, emulatorHost);
