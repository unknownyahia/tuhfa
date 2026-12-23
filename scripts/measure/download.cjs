/** What someone downloads before the first page can be used, and the largest part that comes later. */
const fs = require('node:fs');
const path = require('node:path');
const { gzipSync } = require('node:zlib');

const DIST = path.join(__dirname, '..', '..', 'mobile', 'dist');
const kilobytes = (file) => gzipSync(fs.readFileSync(file), { level: 9 }).length / 1024;

function measureDownload() {
  const page = path.join(DIST, 'index.html');
  if (!fs.existsSync(page)) throw new Error('The website is not built yet. Run: npm run web:build');
  if (/"name": *"demo"/.test(fs.readFileSync(path.join(DIST, '..', 'src', 'config', 'env.generated.json'), 'utf8'))) {
    throw new Error('What is built is the demo, which carries its own backend. Run: npm run env -- local && npm run web:build');
  }
  const scripts = [...fs.readFileSync(page, 'utf8').matchAll(/<script[^>]+src="?\/([^"\s>]+)/g)].map(([, name]) => name);
  if (scripts.length === 0) throw new Error('No scripts were found in the page, so there is nothing to measure.');
  const later = fs.readdirSync(path.join(DIST, 'js')).filter((name) => name.endsWith('.js'));
  return {
    'download.first': scripts.reduce((sum, name) => sum + kilobytes(path.join(DIST, name)), 0),
    'download.largestLater': Math.max(...later.map((name) => kilobytes(path.join(DIST, 'js', name)))),
  };
}

module.exports = { measureDownload };
