#!/usr/bin/env node
/**
 * Turns a place from a crash report on the website into a place in the source code.
 *
 *   git checkout <commit in the version>       1.0.0+ab12cd3 was built from ab12cd3
 *   npm run env -- production && npm run web:build
 *   npm run explain -- "app.d3167ec155.js:2:12345"
 *
 * The staff page lists crash reports. Pass one place or the whole text. The same commit builds the
 * same files, so nothing has to be kept. For the phones: npx metro-symbolicate, docs/START_HERE.md.
 */
const fs = require('node:fs');
const path = require('node:path');
const { SourceMapConsumer } = require('../mobile/node_modules/source-map-js');

const dist = path.join(__dirname, '..', 'mobile', 'dist');
const PLACE = /([\w.-]+\.js):(\d+):(\d+)/g;

function findMap(file) {
  return [path.join(dist, `${file}.map`), path.join(dist, 'js', `${file}.map`)].find(fs.existsSync);
}

function main(text) {
  const places = [...text.matchAll(PLACE)];
  if (places.length === 0) {
    throw new Error('Example: npm run explain -- "app.d3167ec155.js:2:12345"');
  }
  for (const [whole, file, line, column] of places) {
    const map = findMap(file);
    if (!map) {
      console.log(`${whole}  is not in mobile/dist. Build the commit in the version of the report.`);
      continue;
    }
    const found = new SourceMapConsumer(JSON.parse(fs.readFileSync(map, 'utf8'))).originalPositionFor({ line: Number(line), column: Number(column) - 1 });
    const source = found.source?.replace(/^webpack:\/\/[^/]*\//, 'mobile/');
    console.log(source ? `${whole}  ${source}:${found.line}${found.name ? `  ${found.name}` : ''}` : `${whole}  has no place in the source.`);
  }
}

try {
  main(process.argv.slice(2).join(' '));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
