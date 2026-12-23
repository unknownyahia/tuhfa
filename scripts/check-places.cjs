#!/usr/bin/env node
/**
 * Compares content/places.csv with OpenStreetMap, and says which facts are due for another look.
 *
 *   npm run places:check
 *   npm run places:check -- --file other.csv
 *
 * Pins that were set from memory were up to 1.4 km off, and nobody could see it in the file. So every
 * row names its source, and this command asks the map where that object is now: one request for up to
 * 50 places. It changes nothing. A place that moved on the map may have moved, or someone may have
 * drawn it better: go and look, or ask.
 *
 * Map data © OpenStreetMap contributors, through Nominatim. Their rules: one request a second at
 * most, and never from the app itself. https://operations.osmfoundation.org/policies/nominatim/
 */
const fs = require('node:fs');
const path = require('node:path');
const shared = require('../functions/shared');
const { toRecords } = require('./import-places.cjs');

const root = path.resolve(__dirname, '..');
const FAR_M = 250;
const LOOK_AGAIN_DAYS = 180;
const PAGE = 50;
const DAY_MS = 24 * 60 * 60_000;

const osmIdOf = (row) => row.source.match(/osm:(node|way|relation)\/(\d+)/)?.slice(1) ?? null;
const keyOf = ([type, id]) => `${type}/${id}`;

/** Where the map has these objects, as { 'way/123': { lat, lng } }. */
async function whereTheyAre(ids) {
  const found = {};
  for (let from = 0; from < ids.length; from += PAGE) {
    if (from > 0) await new Promise((resolve) => setTimeout(resolve, 1100));
    const list = ids.slice(from, from + PAGE).map(([type, id]) => `${type[0].toUpperCase()}${id}`).join(',');
    const answer = await fetch(`https://nominatim.openstreetmap.org/lookup?format=jsonv2&osm_ids=${list}`, {
      headers: { 'User-Agent': `${shared.BRAND.appId}, place check` },
    });
    if (!answer.ok) throw new Error(`OpenStreetMap answered ${answer.status}. Try again in a few minutes.`);
    for (const { osm_type: type, osm_id: id, lat, lon } of await answer.json()) {
      found[`${type}/${id}`] = { lat: Number(lat), lng: Number(lon) };
    }
  }
  return found;
}

/** What to look at, one line for each finding. */
function compare(rows, found, nowMs = Date.now()) {
  return rows.flatMap((row) => {
    const say = [];
    const id = osmIdOf(row);
    if (!row.source) {
      say.push('no source: where do these facts come from?');
    } else if (!id) {
      say.push('not on OpenStreetMap, so nobody can compare the pin from here. Stand there and take the position');
    } else if (!found[keyOf(id)]) {
      say.push(`${keyOf(id)} is gone from the map. Closed, or drawn again?`);
    } else {
      const meters = Math.round(shared.distanceKm({ lat: Number(row.lat), lng: Number(row.lng) }, found[keyOf(id)]) * 1000);
      if (meters > FAR_M) say.push(`the pin is ${meters} m from ${keyOf(id)} on the map`);
    }
    const checked = row.checked_on ? Date.parse(row.checked_on) : null;
    if (checked !== null && nowMs - checked > LOOK_AGAIN_DAYS * DAY_MS) {
      say.push(`last checked on ${row.checked_on}: that is more than ${LOOK_AGAIN_DAYS} days ago`);
    }
    return say.map((text) => `${row.id}: ${text}`);
  });
}

async function main(argv) {
  const at = argv.indexOf('--file');
  const rows = toRecords(fs.readFileSync(at === -1 ? path.join(root, 'content', 'places.csv') : path.resolve(argv[at + 1]), 'utf8'));
  const findings = compare(rows, await whereTheyAre(rows.map(osmIdOf).filter(Boolean)));
  findings.forEach((line) => console.log(line));
  const drafts = rows.filter((row) => row.status === 'draft').length;
  console.log(`${rows.length} places, ${findings.length} to look at, ${drafts} still drafts.`);
  process.exitCode = findings.length > 0 ? 1 : 0;
}

if (require.main === module) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

module.exports = { compare };
