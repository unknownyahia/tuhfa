/**
 * What the app gets from Firebase's library for browsers, for the demo in a browser tab. The names are Firebase's. The
 * answers come from the database in this tab, and from the backend's own code, which runs in it as well.
 */
import { db, FieldValue, files, findPerson, getStorage as openStorage, people, Timestamp } from './server.cjs';
import { openTown } from './town';

/** Every answer waits for the town, or the first page would show an empty list. */
const town = openTown();

// firebase/app and firebase/app-check
export const getApps = () => [];
export const getApp = () => ({});
export const initializeApp = () => ({});
export const initializeAppCheck = () => undefined;
export class ReCaptchaEnterpriseProvider {}

// firebase/firestore
export { Timestamp };
export const { serverTimestamp } = FieldValue;
export const getFirestore = () => db;
export const initializeFirestore = () => db;
export const persistentLocalCache = () => undefined;
export const persistentMultipleTabManager = () => undefined;
export const connectFirestoreEmulator = () => undefined;

const PICTURE = /\/o\/([^?]+)\?alt=media$/;
/** The backend names a photo by the address it would have. In this tab it has another one. */
function withPicture(data) {
  const path = PICTURE.exec(data?.imageUrl ?? '')?.[1];
  return path ? { ...data, imageUrl: files.get(decodeURIComponent(path))?.url ?? null } : data;
}
const show = (snapshot) => ({ id: snapshot.id, ref: snapshot.ref, exists: () => snapshot.exists, data: () => withPicture(snapshot.data()), metadata: { fromCache: false } });
const showAll = (found) => (found.docs ? { docs: found.docs.map(show), size: found.size, empty: found.empty, metadata: { fromCache: false } } : show(found));

export const doc = (_db, ...path) => db.doc(path.join('/'));
export const collection = (_db, ...path) => db.collection(path.join('/'));
export const where = (...step) => (query) => query.where(...step);
export const orderBy = (...step) => (query) => query.orderBy(...step);
export const limit = (...step) => (query) => query.limit(...step);
export const query = (from, ...steps) => steps.reduce((found, step) => step(found), from);

export const getDoc = (ref) => town.then(() => ref.get()).then(showAll);
export const getDocs = getDoc;
export const setDoc = (ref, data) => ref.set(data);
export const updateDoc = (ref, data) => ref.update(data);
export const deleteDoc = (ref) => ref.delete();
export function onSnapshot(ref, ...rest) {
  const onChange = rest.find((value) => typeof value === 'function');
  let stop = () => undefined;
  let isOver = false;
  town.then(() => {
    if (!isOver) stop = ref.onSnapshot((found) => onChange(showAll(found)));
  });
  return () => {
    isOver = true;
    stop();
  };
}

// firebase/functions
export const getFunctions = () => ({});
export const connectFunctionsEmulator = () => undefined;
const plain = (value) => JSON.parse(JSON.stringify(value));
export const httpsCallable = (_functions, name) => async (request) => {
  const backend = await town;
  const person = auth.currentUser;
  const token = person && { email: person.email, email_verified: person.emailVerified, auth_time: Math.floor(person.enteredAt / 1000) };
  const answer = await backend[name]({ data: plain(request ?? {}), auth: person ? { uid: person.uid, token } : undefined });
  return { data: plain(answer ?? null) };
};

// firebase/auth
export const browserLocalPersistence = undefined;
export const auth = { currentUser: null };
const observers = new Set();
const refuse = (code) => Promise.reject(Object.assign(new Error(code), { code: `auth/${code}` }));

/** An account of this tab. Nobody can send an email from here, so asking again whether it is confirmed confirms it. */
function enter(person) {
  auth.currentUser = person && {
    ...person,
    enteredAt: Date.now(),
    getIdToken: async () => 'demo',
    reload: async () => {
      person.emailVerified = true;
      auth.currentUser = { ...auth.currentUser, emailVerified: true };
    },
  };
  observers.forEach((tell) => tell(auth.currentUser));
  return { user: auth.currentUser };
}

export const getAuth = () => auth;
export const initializeAuth = () => auth;
export const connectAuthEmulator = () => undefined;
export function onAuthStateChanged(_auth, tell) {
  observers.add(tell);
  queueMicrotask(() => tell(auth.currentUser));
  return () => observers.delete(tell);
}
export async function signInWithEmailAndPassword(_auth, email, password) {
  await town;
  const person = findPerson(email);
  return person && person.password === password ? enter(person) : refuse('invalid-credential');
}
export async function createUserWithEmailAndPassword(_auth, email, password) {
  await town;
  if (findPerson(email)) return refuse('email-already-in-use');
  const person = { uid: db.collection('people').doc().id, email: email.trim().toLowerCase(), password, emailVerified: false };
  people.set(person.uid, person);
  return enter(person);
}
export const signOut = async () => void enter(null);
export const sendEmailVerification = async () => undefined;
export const sendPasswordResetEmail = async () => undefined;
export const EmailAuthProvider = { credential: (email, password) => ({ email, password }) };
export const reauthenticateWithCredential = async (_user, { email, password }) => signInWithEmailAndPassword(auth, email, password);

// firebase/storage
export const getStorage = () => ({});
export const connectStorageEmulator = () => undefined;
export const ref = (_storage, path) => path;
export const uploadBytes = (path, blob) => openStorage().bucket().file(path).save(blob);
