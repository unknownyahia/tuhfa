import { connectAuthEmulator, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, type Firestore } from 'firebase/firestore';
import { connectFunctionsEmulator, type Functions } from 'firebase/functions';

import { EMULATOR_PORTS } from '../config/env';

type Services = { auth: Auth; db: Firestore; functions: Functions };

/** Runs before anything else uses the services. A null host means a real project. */
export function connectEmulators({ auth, db, functions }: Services, host: string | null) {
  if (host === null) {
    return;
  }

  try {
    connectAuthEmulator(auth, `http://${host}:${EMULATOR_PORTS.auth}`, { disableWarnings: true });
    connectFirestoreEmulator(db, host, EMULATOR_PORTS.firestore);
    connectFunctionsEmulator(functions, host, EMULATOR_PORTS.functions);
  } catch {
    // Fast refresh runs this module twice. The services are already connected.
  }
}
