#!/usr/bin/env node
/**
 * Says how good the product is in numbers, and fails when one is worse than we accept.
 *
 *   npm run measure                          search and download, about a minute
 *   npm run measure -- search                one part
 *   npm run measure -- tests                 breaks one promise at a time: does a test notice? 35 minutes
 *   npm run measure -- --save "why"          adds the numbers to scripts/measure/history.csv
 *
 * What we accept is in scripts/measure/limits.json, next to where each number comes from. When
 * something gets better, move its limit too, so that it cannot get worse again unnoticed.
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const folder = path.join(__dirname, 'measure');
const { limits } = JSON.parse(fs.readFileSync(path.join(folder, 'limits.json'), 'utf8'));

const PARTS = {
  search() {
    const { measureSearch } = require('./measure/search.cjs');
    const { areas, ...questions } = measureSearch('judge');
    return {
      ...Object.fromEntries(Object.entries(questions).flatMap(([name, by]) => [[`search.${name}.en`, by.en.share], [`search.${name}.ar`, by.ar.share]])),
      'search.inAnArea': areas.share,
    };
  },
  download: () => require('./measure/download.cjs').measureDownload(),
  tests(words) {
    const { tried, missed } = require('./measure/mutations.cjs').measureTests(words);
    return words ? {} : { 'tests.noticed': (tried - missed.length) / tried };
  },
};
const USUAL = ['search', 'download'];

const isShare = (limit) => limit.unit === undefined;
const show = (value, limit) => (isShare(limit) ? `${(value * 100).toFixed(1)}%` : `${value.toFixed(limit.unit === 'KB' ? 0 : 3)} ${limit.unit}`.trim());
const isMissed = (value, { least, most }) => (least !== undefined && value < least) || (most !== undefined && value > most);

function save(numbers, why) {
  const commit = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: __dirname, encoding: 'utf8' }).stdout.trim() || 'unknown';
  const day = new Date().toISOString().slice(0, 10);
  const cell = (text) => `"${text.replaceAll('"', '""')}"`;
  const lines = Object.entries(numbers).map(([name, value]) => [day, commit, name, value.toFixed(4), cell(why)].join(','));
  fs.appendFileSync(path.join(folder, 'history.csv'), `${lines.join('\n')}\n`);
  console.log(`Added ${lines.length} lines to scripts/measure/history.csv. Commit them with the change they belong to.`);
}

function main(argv) {
  const saveAt = argv.indexOf('--save');
  const why = saveAt === -1 ? null : argv[saveAt + 1];
  if (saveAt !== -1 && !why) throw new Error('Say why, for whoever reads the history: npm run measure -- --save "New search"');
  const words = argv.filter((_, index) => saveAt === -1 || index < saveAt);
  const names = words[0] === 'tests' ? ['tests'] : words.length > 0 ? words : USUAL;
  const unknown = names.find((name) => !PARTS[name]);
  if (unknown) throw new Error(`There is no "${unknown}". Choose from: ${Object.keys(PARTS).join(', ')}.`);

  const numbers = Object.assign({}, ...names.map((name) => PARTS[name](words[1] ?? '')));
  const missed = [];
  for (const [name, value] of Object.entries(numbers)) {
    const limit = limits[name];
    if (!limit) throw new Error(`"${name}" has no limit in scripts/measure/limits.json.`);
    const bad = isMissed(value, limit);
    if (bad) missed.push(name);
    const accepted = limit.least !== undefined ? `at least ${show(limit.least, limit)}` : `at most ${show(limit.most, limit)}`;
    console.log(`${bad ? 'WORSE ' : 'ok    '} ${name.padEnd(24)} ${show(value, limit).padStart(8)}   ${accepted.padEnd(18)} ${limit.what}`);
  }
  if (why) save(numbers, why);
  if (missed.length > 0) throw new Error(`\nWorse than we accept: ${missed.join(', ')}. Find out why before you change the limit.`);
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

module.exports = { limits };
