#!/usr/bin/env node
/**
 * Publishes places from a spreadsheet, in both languages.
 *
 *   npm run places:import                                        show what content/places.csv would change locally
 *   npm run places:import -- --apply                             change the local emulator
 *   npm run places:import -- --project my-staging                show what it would change in a real project
 *   npm run places:import -- --project my-staging --apply --confirm my-staging
 *   npm run places:import -- --file other.csv
 *
 * Edit content/places.csv in any spreadsheet and save it as CSV (UTF-8). One row is one place:
 *
 *   id           never change it: links, updates and saved places point to it
 *   status       published, hidden, or draft (not sent at all)
 *   name_en, name_ar, summary_en, summary_ar
 *   area         an area id from mobile/src/shared/catalog.ts, such as al-wakrah
 *   lat, lng     where the door is
 *   category     one category id. `also` takes more of them, separated by |
 *   tags         words people search for in either language, separated by |
 *   image_url    an https address of a photo you may use. Empty shows the scene of its category
 *   link_url     the place's own https website
 *   checked_on   the day someone checked these facts, 2026-12-24. Everyone sees it. Empty shows no "checked" mark
 *   source       where the facts come from, separated by |: osm:way/123 (an object on OpenStreetMap),
 *                overture:<id>, an https address, or visit. Nothing is published without one
 *   note         for the team. It stays in this file
 *
 * Nothing is written while a row has a mistake. Places that are missing from the file stay as they
 * are: to take one away, set its status to hidden.
 */
const fs = require('node:fs');
const path = require('node:path');
const { isDeepStrictEqual } = require('node:util');

const { readTarget } = require('./target.cjs');

const root = path.resolve(__dirname, '..');
const COLUMNS = ['id', 'status', 'name_en', 'name_ar', 'area', 'lat', 'lng', 'category', 'also', 'tags', 'summary_en', 'summary_ar', 'image_url', 'link_url', 'checked_on', 'source'];
/** What can be looked up again by someone else, or a person who stood there. */
const SOURCE = /^(osm:(node|way|relation)\/\d+|overture:[0-9a-f-]{36}|https:\/\/\S+|visit)$/;
const STATES = ['published', 'hidden', 'draft'];
/** Farther than this from the middle of its area, and the position or the area is probably wrong. */
const FAR_KM = 6;

/** Commas, quotes and line breaks inside "quoted" cells, as every spreadsheet writes them. */
function parseCsv(text) {
  const rows = [[]];
  let cell = '';
  let isQuoted = false;
  const body = text.replace(/^\uFEFF/, '');
  for (let index = 0; index < body.length; index += 1) {
    const sign = body[index];
    if (isQuoted) {
      if (sign !== '"') cell += sign;
      else if (body[index + 1] === '"') cell += body[(index += 1)];
      else isQuoted = false;
    } else if (sign === '"') {
      isQuoted = true;
    } else if (sign === ',' || sign === '\n') {
      rows.at(-1).push(cell);
      cell = '';
      if (sign === '\n') rows.push([]);
    } else if (sign !== '\r') {
      cell += sign;
    }
  }
  rows.at(-1).push(cell);
  return rows.filter((row) => row.some((value) => value.trim() !== ''));
}

function toRecords(text) {
  const [header = [], ...rows] = parseCsv(text);
  const names = header.map((name) => name.trim().toLowerCase());
  const missing = COLUMNS.filter((name) => !names.includes(name));
  if (missing.length > 0) {
    throw new Error(`The first row must name the columns. Missing: ${missing.join(', ')}`);
  }
  return rows.map((row, index) => ({
    line: index + 2,
    ...Object.fromEntries(names.map((name, column) => [name, (row[column] ?? '').trim()])),
  }));
}

/** Checks one row. Returns the place as it will be stored, with what is wrong and what looks odd. */
function readPlace(row, shared) {
  const errors = [];
  const warnings = [];
  const list = (value) => value.split('|').map((part) => part.trim()).filter(Boolean);
  const https = (column) => {
    if (row[column] && !/^https:\/\/[^\s]+$/.test(row[column])) errors.push(`${column} must start with https://`);
    return row[column] || null;
  };

  if (!/^[a-z0-9][a-z0-9-]{2,79}$/.test(row.id)) errors.push('id takes small letters, digits and dashes, 3 to 80 of them');
  if (!STATES.includes(row.status)) errors.push(`status is one of ${STATES.join(', ')}`);
  if (!row.name_en) errors.push('name_en is empty');
  if (!row.name_ar) errors.push('name_ar is empty');
  if (/[\u0600-\u06FF]/.test(row.name_en)) warnings.push('name_en holds Arabic letters');
  if (row.name_ar && !/[\u0600-\u06FF]/.test(row.name_ar)) warnings.push('name_ar holds no Arabic letters');
  for (const column of ['name_en', 'name_ar']) if (row[column].length > shared.LIMITS.title) errors.push(`${column} is longer than ${shared.LIMITS.title}`);
  for (const column of ['summary_en', 'summary_ar']) if (row[column].length > shared.LIMITS.placeSummary) errors.push(`${column} is longer than ${shared.LIMITS.placeSummary}`);
  if (Boolean(row.summary_en) !== Boolean(row.summary_ar)) warnings.push('the summary is in one language only');

  const area = shared.getArea(row.area);
  if (!area) errors.push(`area "${row.area}" is not in the catalog`);
  const point = { lat: Number(row.lat), lng: Number(row.lng) };
  if (row.lat === '' || row.lng === '' || !shared.isPoint(point)) errors.push('lat and lng must be numbers');
  else if (!shared.isInsideMarket(point)) errors.push('the position is outside Qatar (are lat and lng swapped?)');
  else if (area && shared.distanceKm(point, area.center) > Math.max(FAR_KM, area.radiusKm * 1.5)) {
    warnings.push(`${Math.round(shared.distanceKm(point, area.center))} km from the middle of ${area.name.en}`);
  }

  const also = list(row.also);
  for (const id of [row.category, ...also]) if (!shared.isCategoryId(id)) errors.push(`category "${id}" is not one of ${shared.CATEGORY_IDS.join(', ')}`);
  const checked = row.checked_on === '' ? null : shared.wallTimeToMs({ date: row.checked_on, time: '12:00' });
  if (row.checked_on !== '' && (checked === null || checked > Date.now())) errors.push('checked_on is a past day, written 2026-12-24');
  if (checked === null && row.status === 'published') warnings.push('nobody has checked it yet');
  const sources = list(row.source);
  for (const source of sources) if (!SOURCE.test(source)) errors.push(`source "${source}" is not osm:way/123, overture:<id>, an https address or visit`);
  if (sources.length === 0 && (row.status === 'published' || checked !== null)) errors.push('source is empty: where do these facts come from?');

  return {
    errors,
    warnings,
    place: {
      state: row.status,
      name: { en: row.name_en, ar: row.name_ar },
      categoryId: row.category,
      extraCategoryIds: also,
      areaId: row.area,
      point,
      tags: list(row.tags),
      summary: row.summary_en || row.summary_ar ? { en: row.summary_en, ar: row.summary_ar || null } : null,
      imageUrl: https('image_url'),
      linkUrl: https('link_url'),
      sources,
      checkedMs: checked,
    },
  };
}

async function main() {
  const args = readTarget(process.argv.slice(2), ['--file']);
  const shared = require('../functions/shared');
  const file = path.resolve(args['--file'] ?? path.join(root, 'content', 'places.csv'));
  const records = toRecords(fs.readFileSync(file, 'utf8'));
  const read = records.map((row) => ({ row, ...readPlace(row, shared) }));

  const seen = new Set();
  for (const entry of read) {
    if (seen.has(entry.row.id)) entry.errors.push('this id is used twice');
    seen.add(entry.row.id);
    const show = (kind, text) => console.log(`line ${entry.row.line}  ${entry.row.id || '(no id)'}  ${kind}: ${text}`);
    entry.errors.forEach((text) => show('mistake', text));
    entry.warnings.forEach((text) => show('look at', text));
  }
  const mistakes = read.filter((entry) => entry.errors.length > 0).length;
  if (mistakes > 0) {
    throw new Error(`${mistakes} of ${read.length} rows have mistakes. Nothing was changed.`);
  }

  const { Timestamp, db, refs } = require('../functions/src/store.js');
  const { buildPlaceItem } = require('../functions/src/publicItems.js');
  const now = Timestamp.now();
  const count = { new: 0, changed: 0, same: 0, hidden: 0, draft: 0 };

  for (const { row, place: { checkedMs, ...next } } of read) {
    if (next.state === 'draft') {
      count.draft += 1;
      continue;
    }
    // Read and written together, so that a place staff hide at this moment stays hidden.
    const { kind, place, isHeld } = await db.runTransaction(async (transaction) => {
      const ref = refs.place(row.id);
      const current = (await transaction.get(ref)).data();
      const isHeld = current?.heldByStaff === true && next.state === 'published';
      const place = { schemaVersion: shared.SCHEMA_VERSION, ...next, ...(isHeld ? { state: 'hidden' } : {}), verifiedAt: checkedMs === null ? null : Timestamp.fromMillis(checkedMs) };
      const isSame = current !== undefined && Object.entries(place).every(([key, value]) => isDeepStrictEqual(current[key] ?? null, value));
      const kind = !current ? 'new' : isSame ? 'same' : 'changed';
      if (args.apply && kind !== 'same') {
        const stored = { ...place, createdAt: current?.createdAt ?? now, updatedAt: now };
        transaction.set(ref, stored, { merge: true });
        if (stored.state === 'published') {
          transaction.set(refs.item('place', row.id), buildPlaceItem(row.id, stored));
        } else {
          transaction.delete(refs.item('place', row.id));
        }
      }
      return { kind, place, isHeld };
    });
    count[kind] += 1;
    if (place.state === 'hidden') count.hidden += 1;
    if (isHeld) console.log(`! ${row.id}  stays hidden: a moderator hid it. Restore it in the app first.`);
    if (kind !== 'same') console.log(`${kind === 'new' ? '+' : '~'} ${row.id}  ${place.name.en} / ${place.name.ar}${place.state === 'hidden' ? '  (hidden)' : ''}`);
  }

  if (args.apply && count.new + count.changed > 0) {
    // New names are known at once, and not only after the nightly job.
    await require('../functions/src/maintenance.js').rollUpWords(Date.now());
  }
  console.log(
    `${args.project}: ${count.new} new, ${count.changed} changed, ${count.same} the same, ${count.hidden} hidden, ${count.draft} drafts left out.` +
      (args.apply ? '' : ' Nothing was written. Add --apply to do it.')
  );
}

if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error.message);
      process.exit(1);
    });
}

module.exports = { parseCsv, readPlace, toRecords };
