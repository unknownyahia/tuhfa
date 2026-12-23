import backend from '../../functions/src/endpoints';
import { fillTown } from '../../scripts/sample-town.cjs';
import { db, findPerson, getStorage, people } from './server.cjs';

/** The same as on a developer's computer. Whoever reads the code may sign in with it by hand. */
const PASSWORD = 'local-only';
const DRAWINGS = { outdoors: require('../assets/art/outdoors.webp') };

/** Builds the invented town with the backend's own code, new for each visit, and hands over the backend. */
export async function openTown() {
  await fillTown({
    nowMs: Date.now(),
    createPerson: async (email) => {
      const uid = `demo-${email.split('@')[0]}`;
      people.set(uid, { uid, email, password: PASSWORD, emailVerified: true });
      return uid;
    },
    sendPhoto: async (drawing, path) => getStorage().bucket().file(path).save(await (await fetch(DRAWINGS[drawing])).blob()),
  });
  return backend;
}

/** An account remembers its language. In the demo the visitor's counts, whoever they look around as. */
export const speak = (email, language) => db.doc(`users/${findPerson(email).uid}`).update({ language });
