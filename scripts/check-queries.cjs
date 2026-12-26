#!/usr/bin/env node
/**
 * Checks that every Firestore query has the index it needs, that no index is left over, and that
 * firebase.json asks for the database they were made for.
 *
 *   npm run queries:check               fail if something is missing (runs in CI)
 *   npm run queries:check -- --write    remember the queries as they are now
 *
 * The emulator answers any query, so a missing index is otherwise first noticed by a person in
 * production. scripts/queries.json lists the queries. After changing one in the code: change it
 * there, change firestore.indexes.json, and run this with --write.
 */
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const listFile = path.join(__dirname, 'queries.json');
const list = JSON.parse(fs.readFileSync(listFile, 'utf8'));
const { indexes, fieldOverrides } = JSON.parse(fs.readFileSync(path.join(root, 'firestore.indexes.json'), 'utf8'));
const problems = [];

// ---- Did a query change without the list? --------------------------------------------------------

function sourceFiles(folder) {
  return fs.readdirSync(path.join(root, folder), { withFileTypes: true }).flatMap((entry) => {
    const file = `${folder}/${entry.name}`;
    return entry.isDirectory() ? sourceFiles(file) : /\.(js|ts|tsx)$/.test(entry.name) ? [file] : [];
  });
}

/** Only the lines that shape a query count, so moving code around does not raise a false alarm. */
function fingerprint(file) {
  const lines = fs
    .readFileSync(path.join(root, file), 'utf8')
    .split('\n')
    .filter((line) => /\b(where|orderBy|collectionGroup)\(/.test(line))
    .map((line) => line.trim());
  return lines.length > 0 ? createHash('sha1').update(lines.join('\n')).digest('hex').slice(0, 12) : null;
}

const files = Object.fromEntries(
  ['functions/src', 'mobile/src'].flatMap(sourceFiles).flatMap((file) => {
    const print = fingerprint(file);
    return print ? [[file, print]] : [];
  })
);

if (process.argv.includes('--write')) {
  fs.writeFileSync(listFile, `${JSON.stringify({ ...list, files }, null, 2)}\n`);
  console.log(`Remembered the queries of ${Object.keys(files).length} files.`);
} else {
  for (const file of new Set([...Object.keys(files), ...Object.keys(list.files)])) {
    if (files[file] !== list.files[file]) {
      problems.push(`${file}: its queries changed. Update scripts/queries.json, then run: npm run queries:check -- --write`);
    }
  }
}

// ---- Does each query have its index? -------------------------------------------------------------

const used = new Set();

function describe(query) {
  const parts = [...(query.equals ?? []), ...(query.contains ? [`${query.contains} (contains)`] : []), ...(query.order ?? []).map(([field, way]) => `${field} ${way}`)];
  return `${query.group ? 'all ' : ''}${query.collection}: ${parts.join(', ')}`;
}

/** Equality fields may come in any sequence, but before the array and the sorted fields. */
function serves(index, query) {
  if (index.collectionGroup !== query.collection || index.queryScope !== (query.group ? 'COLLECTION_GROUP' : 'COLLECTION')) {
    return false;
  }
  const equals = query.equals ?? [];
  const order = query.order ?? [];
  const wanted = equals.length + (query.contains ? 1 : 0) + order.length;
  if (index.fields.length !== wanted) {
    return false;
  }
  const plain = index.fields.slice(0, wanted - order.length);
  const sorted = index.fields.slice(wanted - order.length);
  return (
    equals.every((field) => plain.some((entry) => entry.fieldPath === field && entry.order)) &&
    (!query.contains || plain.some((entry) => entry.fieldPath === query.contains && entry.arrayConfig === 'CONTAINS')) &&
    order.every(([field, way], place) => sorted[place].fieldPath === field && sorted[place].order === (way === 'desc' ? 'DESCENDING' : 'ASCENDING'))
  );
}

for (const query of list.queries) {
  const fields = (query.equals ?? []).length + (query.contains ? 1 : 0) + (query.order ?? []).length;
  if (fields > 1) {
    const index = indexes.findIndex((entry) => serves(entry, query));
    if (index === -1) {
      problems.push(`No index for "${describe(query)}" (${query.file}). Add it to firestore.indexes.json.`);
    } else {
      used.add(index);
    }
  } else if (query.group) {
    // One field needs no index of its own, except across a whole collection group.
    const [field] = [...(query.equals ?? []), ...(query.order ?? []).map(([name]) => name)];
    const override = fieldOverrides.find((entry) => entry.collectionGroup === query.collection && entry.fieldPath === field);
    if (field && !override?.indexes.some((entry) => entry.queryScope === 'COLLECTION_GROUP')) {
      problems.push(`No collection group index for "${describe(query)}" (${query.file}). Add a fieldOverride to firestore.indexes.json.`);
    }
  }
}
indexes.forEach((index, place) => {
  if (!used.has(place)) {
    problems.push(`Nothing uses the index on ${index.collectionGroup} (${index.fields.map((field) => field.fieldPath).join(', ')}). Each one slows down writes, so remove it or list its query.`);
  }
});

// ---- Is it the database they were made for? ------------------------------------------------------

/**
 * A deploy makes the database when there is none yet, and firebase.json is all it knows about it.
 * When no place is named there, Firebase's tool takes the United States, and a place can never be
 * changed. The edition matters above: only "standard" makes an index for each single field by itself.
 */
const { firestore, emulators } = JSON.parse(fs.readFileSync(path.join(root, 'firebase.json'), 'utf8'));
const region = /"APP_REGION", \{default: "([^"]+)"/.exec(fs.readFileSync(path.join(root, 'functions/src/config.js'), 'utf8'))[1];
if (firestore.location !== region) {
  problems.push(`firebase.json: a new database would stand in ${firestore.location ?? 'the United States, because no place is named'}. The functions run in ${region}.`);
}
if (firestore.edition !== 'standard' || emulators.firestore.edition !== 'standard') {
  problems.push('firebase.json: the edition of Firestore has to be "standard", for the database and for its emulator. docs/DECISIONS.md says why.');
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`${list.queries.length} queries, ${indexes.length} composite indexes, nothing missing and nothing left over.`);
