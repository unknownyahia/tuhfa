/**
 * Serves mobile/dist the way Firebase Hosting does: the same headers, compressed, and unknown
 * addresses answered by the app. The one difference is that the page may also talk to the emulators.
 */
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const zlib = require('node:zlib');

const root = path.join(__dirname, '..', '..');
const dist = path.join(root, 'mobile', 'dist');
const { headers } = JSON.parse(fs.readFileSync(path.join(root, 'firebase.json'), 'utf8')).hosting;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};
const FOLDER = '/tuhfa';
const EMULATORS = 'http://127.0.0.1:9099 http://127.0.0.1:8080 http://127.0.0.1:5001 http://127.0.0.1:9199';

/** Files with a hash in their name never change. */
const isForever = (file) => /\.[0-9a-f]{10}\.\w+$/.test(file);
const isText = (file) => /\.(html|js|txt|webmanifest)$/.test(file);

const everywhere = Object.fromEntries(
  headers
    .find((rule) => rule.source === '**')
    .headers.map(({ key, value }) => [key, value.replace("connect-src 'self'", `connect-src 'self' ${EMULATORS}`).replace("img-src 'self'", `img-src 'self' ${EMULATORS}`)])
);

/** The way GitHub's free pages do it: in a folder, with no headers of ours, and 404.html where there is no file. */
function answerLikePages(request, response) {
  const { pathname } = new URL(request.url, 'http://site');
  const wanted = path.join(dist, pathname.slice(FOLDER.length), pathname.endsWith('/') ? 'index.html' : '');
  const isFile = pathname.startsWith(`${FOLDER}/`) && fs.existsSync(wanted) && fs.statSync(wanted).isFile();
  response.writeHead(isFile ? 200 : 404, { 'Content-Type': TYPES[path.extname(isFile ? wanted : '404.html')] ?? 'application/octet-stream' });
  fs.createReadStream(isFile ? wanted : path.join(dist, '404.html')).pipe(response);
}

function serve(port, { likePages = false } = {}) {
  const server = http.createServer((request, response) => {
    if (likePages) {
      answerLikePages(request, response);
      return;
    }
    const wanted = path.join(dist, decodeURIComponent(new URL(request.url, 'http://site').pathname));
    const isFile = wanted.startsWith(dist) && fs.existsSync(wanted) && fs.statSync(wanted).isFile();
    const file = isFile ? wanted : path.join(dist, 'index.html');
    const isSmall = isText(file) && /\bgzip\b/.test(request.headers['accept-encoding'] ?? '');
    response.writeHead(200, {
      ...everywhere,
      'Cache-Control': isForever(file) ? 'public, max-age=31536000, immutable' : 'no-cache',
      'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
      ...(isSmall ? { 'Content-Encoding': 'gzip' } : {}),
    });
    const bytes = fs.createReadStream(file);
    (isSmall ? bytes.pipe(zlib.createGzip()) : bytes).pipe(response);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

module.exports = { FOLDER, serve };

if (require.main === module) {
  const isDemo = process.argv.includes('--demo');
  serve(3000, { likePages: isDemo }).then(() => console.log(`http://localhost:3000${isDemo ? `${FOLDER}/` : ''}`));
}
