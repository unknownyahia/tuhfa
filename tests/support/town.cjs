/** A database as text that can be compared: every document, in the order of its name. */
const path = require('node:path');

const photoFile = (root, drawing) => path.join(root, 'mobile', 'assets', 'art', `${drawing}.webp`);

/** Keys in the order of the alphabet, and a time as a number. */
function plain(value) {
  if (Array.isArray(value)) return value.map(plain);
  if (value === null || typeof value !== 'object') return value;
  if (typeof value.toMillis === 'function') return { time: value.toMillis() };
  return Object.fromEntries(Object.keys(value).sort().map((name) => [name, plain(value[name])]));
}

/** An id that Firestore makes up. Those of this project come from a fingerprint and have only small letters. */
const BY_CHANCE = /(?<![A-Za-z0-9])(?=[a-z0-9]*[A-Z])[A-Za-z0-9]{20}(?![A-Za-z0-9])/g;

/** Ids by chance are called after the text they stand in, so that they are the same in both. */
function toText(documents) {
  const lines = documents.map(([name, data]) => `${name} ${JSON.stringify(plain(data))}`.replace(/\/b\/[^/]+\/o\//g, '/b/photos/o/'));
  const inOrder = [...lines].sort((one, other) => (one.replace(BY_CHANCE, '') < other.replace(BY_CHANCE, '') ? -1 : 1));
  const names = new Map();
  for (const [id] of inOrder.join('\n').matchAll(BY_CHANCE)) {
    if (!names.has(id)) names.set(id, `by-chance-${names.size}`);
  }
  return lines.map((line) => line.replace(BY_CHANCE, (id) => names.get(id))).sort().join('\n');
}

module.exports = { photoFile, toText };
