/**
 * What the backend in functions/src gets from Firebase and from Node, for the demo in a browser tab. webpack.config.js
 * puts this file in the place of each of those libraries, so the backend's own code runs as it is.
 */
const { Database, FieldValue, Timestamp } = require('./database.cjs');

const db = new Database();

/** Everybody with an account, by id. `client.js` signs them in. */
const people = new Map();
const findPerson = (email) => [...people.values()].find((person) => person.email === email.trim().toLowerCase());

/** Pictures, by path: what was sent, and what the backend has drawn from it. */
const files = new Map();
const bucket = {
  name: 'demo',
  file: (path) => ({
    name: path,
    metadata: { timeCreated: files.get(path)?.at },
    exists: async () => [files.has(path)],
    getMetadata: async () => [{ size: files.get(path).blob.size }],
    download: async () => [files.get(path).blob],
    save: async (blob) => void files.set(path, { blob, url: URL.createObjectURL(blob), at: new Date().toISOString() }),
    delete: async () => void files.delete(path),
  }),
  getFiles: async ({ prefix }) => [[...files.keys()].filter((path) => path.startsWith(prefix)).map(bucket.file)],
  deleteFiles: async ({ prefix }) => void [...files.keys()].filter((path) => path.startsWith(prefix)).forEach((path) => files.delete(path)),
};

/** The backend draws each photo again, so that nothing hidden in the file goes with it. Here the browser's own canvas does it. */
function sharp(blob) {
  let most = Infinity;
  const picture = {
    autoOrient: () => picture,
    resize: ({ width }) => {
      most = width;
      return picture;
    },
    webp: () => picture,
    toBuffer: async () => {
      const image = await createImageBitmap(blob);
      const scale = Math.min(1, most / Math.max(image.width, image.height));
      const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(image.width * scale), height: Math.round(image.height * scale) });
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82));
      return { data, info: { width: canvas.width, height: canvas.height } };
    },
  };
  return picture;
}

class HttpsError extends Error {
  constructor(code, message, details) {
    super(message);
    this.code = code;
    this.details = details;
  }
}

/** The background work, such as telling people that an event has moved: `users/{uid}` and what to do when it changes. */
const reactions = [];
const reactTo = (isMeant) => ({ document }, run) => {
  const names = [...document.matchAll(/\{(\w+)\}/g)].map(([, name]) => name);
  const pattern = new RegExp(`^${document.replace(/\{\w+\}/g, '([^/]+)')}$`);
  reactions.push((change) => {
    const found = isMeant(change) && pattern.exec(change.path);
    const show = (data) => ({ exists: data !== undefined, data: () => data });
    return found && run({ params: Object.fromEntries(names.map((name, at) => [name, found[at + 1]])), data: { before: show(change.before), after: show(change.after), exists: change.after !== undefined } });
  });
};
db.onWrite = (changes) => setTimeout(() => changes.forEach((change) => reactions.forEach((react) => void Promise.resolve(react(change)).catch(console.error))));

const setting = (_name, { default: value } = {}) => ({ value: () => value });
const quiet = () => undefined;

/** Names a request. It has to be the same each time and nothing else: nobody attacks a page that forgets everything. */
function digest(text) {
  const part = (seed) => {
    let [a, b] = [0xdeadbeef ^ seed, 0x41c6ce57 ^ seed];
    for (const letter of text) {
      a = Math.imul(a ^ letter.codePointAt(0), 2654435761);
      b = Math.imul(b ^ letter.codePointAt(0), 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    return (a >>> 0).toString(16).padStart(8, '0');
  };
  return [1, 2, 3, 4, 5, 6, 7, 8].map(part).join('');
}

module.exports = {
  db,
  files,
  findPerson,
  people,
  // firebase-admin/app, /firestore, /auth, /storage
  getApps: () => [db],
  getFirestore: () => db,
  FieldValue,
  Timestamp,
  getAuth: () => ({
    getUserByEmail: async (email) => findPerson(email) ?? Promise.reject(Object.assign(new Error('Unknown'), { code: 'auth/user-not-found' })),
    deleteUser: async (uid) => void people.delete(uid),
  }),
  getStorage: () => ({ bucket: () => bucket }),
  // firebase-functions
  HttpsError,
  onCall: (_options, handler) => handler,
  onDocumentWritten: reactTo(() => true),
  onDocumentCreated: reactTo(({ before, after }) => !before && after),
  onDocumentUpdated: reactTo(({ before, after }) => before && after),
  onSchedule: quiet,
  defineBoolean: setting,
  defineInt: setting,
  defineSecret: setting,
  defineString: setting,
  info: quiet,
  warn: console.warn,
  error: console.error,
  // node:crypto
  createHash: () => ({ update: (text) => ({ digest: () => digest(text) }) }),
  randomBytes: (count) => ({ toString: () => Array.from({ length: count * 2 }, () => Math.floor(Math.random() * 16).toString(16)).join('') }),
  sharp,
};
