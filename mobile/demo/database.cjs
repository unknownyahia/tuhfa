/**
 * A database in memory that behaves like Firestore, as far as this project uses it. The demo runs the real app and the
 * real backend on it, in one browser tab: client.js and server.cjs are the two ways in. What differs from Firestore is
 * found by tests/demo.emulator.test.cjs, which builds the same town in both and compares every document.
 */

class Timestamp {
  constructor(seconds, nanoseconds) {
    this.seconds = seconds;
    this.nanoseconds = nanoseconds;
  }

  static fromMillis(ms) {
    const seconds = Math.floor(ms / 1000);
    return new Timestamp(seconds, Math.round((ms - seconds * 1000) * 1e6));
  }

  static fromDate(date) {
    return Timestamp.fromMillis(date.getTime());
  }

  static now() {
    return Timestamp.fromMillis(Date.now());
  }

  toMillis() {
    return this.seconds * 1000 + Math.floor(this.nanoseconds / 1e6);
  }

  toDate() {
    return new Date(this.toMillis());
  }
}

/** A value that is worked out while it is written, such as "one more than before". */
class Change {
  constructor(from) {
    this.from = from;
  }
}

const GONE = Symbol('gone');
const FieldValue = {
  increment: (by) => new Change((old) => (typeof old === 'number' ? old : 0) + by),
  arrayRemove: (...gone) => new Change((old) => (old ?? []).filter((value) => !gone.includes(value))),
  delete: () => new Change(() => GONE),
  serverTimestamp: () => new Change(() => Timestamp.now()),
};

const isMap = (value) => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const refuse = (code, message) => Object.assign(new Error(message), { code });

/** Nobody shares an object with the database. A date becomes a timestamp, and `undefined` is a mistake. */
function copy(value) {
  if (value === undefined) throw refuse(3, 'Firestore takes no "undefined".');
  if (value instanceof Date) return Timestamp.fromDate(value);
  if (Array.isArray(value)) return value.map(copy);
  return isMap(value) ? Object.fromEntries(Object.entries(value).map(([name, inner]) => [name, copy(inner)])) : value;
}

/** `old` with the new fields in it, down into the maps inside it. What nobody names stays. */
function merge(old, fields) {
  const next = { ...old };
  for (const [name, value] of Object.entries(fields)) {
    put(next, name, isMap(value) ? merge(isMap(next[name]) ? next[name] : {}, value) : value);
  }
  return next;
}

function put(map, name, value) {
  const made = value instanceof Change ? value.from(map[name]) : copy(value);
  if (made === GONE) {
    delete map[name];
  } else {
    map[name] = made;
  }
}

/** Replaces the fields it names. `a.b` names a field inside a map. */
function update(old, fields) {
  const next = copy(old);
  for (const [path, value] of Object.entries(fields)) {
    const names = path.split('.');
    const last = names.pop();
    const map = names.reduce((at, name) => (at[name] = isMap(at[name]) ? at[name] : {}), next);
    put(map, last, isMap(value) ? merge({}, value) : value);
  }
  return next;
}

const KINDS = [(value) => value === null, (value) => typeof value === 'boolean', (value) => typeof value === 'number', (value) => value instanceof Timestamp, (value) => typeof value === 'string'];
const kindOf = (value) => KINDS.findIndex((is) => is(value));

/** The order of Firestore: first the kind of a value, then the value. */
function compare(one, other) {
  const kinds = kindOf(one) - kindOf(other);
  if (kinds !== 0) return kinds;
  const [a, b] = one instanceof Timestamp ? [one.toMillis(), other.toMillis()] : [one, other];
  return a < b ? -1 : a > b ? 1 : 0;
}

const isSame = (one, other) => kindOf(one) === kindOf(other) && compare(one, other) === 0;
const MATCHES = {
  '==': isSame,
  '<': (one, other) => kindOf(one) === kindOf(other) && compare(one, other) < 0,
  '<=': (one, other) => kindOf(one) === kindOf(other) && compare(one, other) <= 0,
  '>': (one, other) => kindOf(one) === kindOf(other) && compare(one, other) > 0,
  '>=': (one, other) => kindOf(one) === kindOf(other) && compare(one, other) >= 0,
  in: (one, others) => others.some((other) => isSame(one, other)),
  'array-contains': (list, other) => Array.isArray(list) && list.some((one) => isSame(one, other)),
};
const isRange = (how) => '<>'.includes(how[0]);

const NAME = '__name__';
const read = (path, data, field) => (field === NAME ? path : field.split('.').reduce((at, name) => at?.[name], data));
const ID_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const createId = () => Array.from({ length: 20 }, () => ID_LETTERS[Math.floor(Math.random() * ID_LETTERS.length)]).join('');

class Snapshot {
  constructor(ref, data) {
    this.ref = ref;
    this.id = ref.id;
    this.stored = data;
  }

  get exists() {
    return this.stored !== undefined;
  }

  data() {
    return this.stored && copy(this.stored);
  }

  get(field) {
    return read(this.ref.path, this.stored, field);
  }
}

class Database {
  documents = new Map();
  watchers = new Set();
  /** Called after each write with what changed: `{ path, before, after }`. */
  onWrite = () => undefined;
  turn = Promise.resolve();

  doc = (path) => new Document(this, path);
  collection = (path) => new Query(this, { isIn: (at) => at.startsWith(`${path}/`) && !at.slice(path.length + 1).includes('/'), path });
  collectionGroup = (name) => new Query(this, { isIn: (at) => at.split('/').at(-2) === name });

  /** All of these or none. */
  write(writes) {
    const after = new Map();
    for (const { how, path, fields } of writes) {
      const old = after.has(path) ? after.get(path) : this.documents.get(path);
      if (how === 'create' && old) throw refuse(6, `Document already exists: ${path}`);
      if (how === 'update' && !old) throw refuse(5, `No document to update: ${path}`);
      const next = { create: () => merge({}, fields), set: () => merge({}, fields), merge: () => merge(old ?? {}, fields), update: () => update(old, fields), delete: () => undefined }[how]();
      after.set(path, next);
    }
    const changes = [...after].map(([path, next]) => ({ path, before: this.documents.get(path), after: next }));
    changes.forEach(({ path, after: next }) => (next ? this.documents.set(path, next) : this.documents.delete(path)));
    this.watchers.forEach((look) => look());
    this.onWrite(changes);
  }

  /** One after the other, so none can write between what another one reads and writes. */
  runTransaction(work) {
    const mine = this.turn.then(async () => {
      const batch = this.batch();
      const get = (what) => {
        if (batch.writes.length > 0) throw refuse(3, 'Firestore wants every read of a transaction before its first write.');
        return what.get();
      };
      const result = await work(Object.assign(batch, { get }));
      await batch.commit();
      return result;
    });
    this.turn = mine.catch(() => undefined);
    return mine;
  }

  batch() {
    const writes = [];
    const note = (how) => (ref, fields, options) => void writes.push({ how: options?.merge ? 'merge' : how, path: ref.path, fields });
    return { writes, create: note('create'), set: note('set'), update: note('update'), delete: note('delete'), commit: async () => this.write(writes) };
  }

  bulkWriter() {
    const { commit, ...batch } = this.batch();
    return { ...batch, close: commit };
  }

  async recursiveDelete({ path }) {
    this.write([...this.documents.keys()].filter((at) => at === path || at.startsWith(`${path}/`)).map((at) => ({ how: 'delete', path: at })));
  }

  /** Tells what `look` finds now, and again whenever that has changed. */
  watch(look, onChange) {
    let last;
    let isOver = false;
    const check = () =>
      queueMicrotask(() => {
        const found = look();
        const text = JSON.stringify(found);
        if (!isOver && text !== last) {
          last = text;
          onChange();
        }
      });
    this.watchers.add(check);
    check();
    return () => {
      isOver = true;
      this.watchers.delete(check);
    };
  }
}

class Document {
  constructor(database, path) {
    this.database = database;
    this.path = path;
    this.id = path.split('/').at(-1);
  }

  /** The collection it is in. Its own parent is the document above, as in `users/x` for `users/x/favorites/y`. */
  get parent() {
    const above = this.path.split('/').slice(0, -2).join('/');
    return { parent: above ? new Document(this.database, above) : null };
  }

  snapshot = () => new Snapshot(this, this.database.documents.get(this.path));
  get = async () => this.snapshot();
  onSnapshot = (onChange) => this.database.watch(() => this.database.documents.get(this.path) ?? null, () => onChange(this.snapshot()));

  set = async (fields, options) => this.database.write([{ how: options?.merge ? 'merge' : 'set', path: this.path, fields }]);
  create = async (fields) => this.database.write([{ how: 'create', path: this.path, fields }]);
  update = async (fields) => this.database.write([{ how: 'update', path: this.path, fields }]);
  delete = async () => this.database.write([{ how: 'delete', path: this.path }]);
}

class Query {
  constructor(database, about) {
    this.database = database;
    this.about = { filters: [], orders: [], most: Infinity, after: null, only: null, ...about };
  }

  with = (about) => new Query(this.database, { ...this.about, ...about });
  where = (field, how, value) => this.with({ filters: [...this.about.filters, { field, how, value: copy(value) }] });
  orderBy = (field, way = 'asc') => this.with({ orders: [...this.about.orders, { field, way }] });
  limit = (most) => this.with({ most });
  startAfter = (snapshot) => this.with({ after: snapshot });
  select = (...only) => this.with({ only });
  count = () => ({ get: async () => ({ data: () => ({ count: this.find().length }) }) });

  doc = (id = createId()) => new Document(this.database, `${this.about.path}/${id}`);
  add = async (fields) => {
    const ref = this.doc();
    await ref.create(fields);
    return ref;
  };

  find() {
    const { filters, isIn, most, after, orders } = this.about;
    const range = filters.find(({ how }) => isRange(how));
    const steps = orders.length > 0 || !range ? [...orders] : [{ field: range.field, way: 'asc' }];
    // The name decides between two that are equal, in the direction of the last field.
    if (!steps.some(({ field }) => field === NAME)) steps.push({ field: NAME, way: steps.at(-1)?.way ?? 'asc' });
    const inOrder = ([onePath, one], [otherPath, other]) => {
      for (const { field, way } of steps) {
        const difference = compare(read(onePath, one, field), read(otherPath, other, field));
        if (difference !== 0) return way === 'desc' ? -difference : difference;
      }
      return 0;
    };
    return [...this.database.documents]
      .filter(([path, data]) => isIn(path) && steps.every(({ field }) => read(path, data, field) !== undefined))
      .filter(([path, data]) => filters.every(({ field, how, value }) => MATCHES[how](read(path, data, field), value)))
      .sort(inOrder)
      .filter((entry) => !after || inOrder(entry, [after.ref.path, after.stored]) > 0)
      .slice(0, most);
  }

  snapshot = () => {
    const { only } = this.about;
    const docs = this.find().map(([path, data]) => new Snapshot(new Document(this.database, path), only ? Object.fromEntries(only.filter((name) => name in data).map((name) => [name, data[name]])) : data));
    return { docs, size: docs.length, empty: docs.length === 0, forEach: (visit) => docs.forEach(visit) };
  };
  get = async () => this.snapshot();
  onSnapshot = (onChange) => this.database.watch(() => this.find(), () => onChange(this.snapshot()));
}

module.exports = { Database, FieldValue, Timestamp };
