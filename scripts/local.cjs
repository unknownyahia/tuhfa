#!/usr/bin/env node
/**
 * The whole product on this computer: emulators, sample data and the web app.
 *
 *   npm run local                        then open http://localhost:3000
 *   npm run local -- --no-web            backend only, for the iOS and Android apps
 *   npm run local -- --host 192.168.1.20 also reachable from a phone on the same Wi-Fi
 *   npm run local -- --check             start everything once, look, and stop: for GitHub, where nobody watches
 *
 * Nothing here can touch a real project: "demo-" project ids do not exist at Firebase.
 * Press Ctrl+C once to stop everything.
 */
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { PORTS, busyPorts, env } = require('./emulators.cjs');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const host = args.includes('--host') ? args[args.indexOf('--host') + 1] : null;
const withWeb = !args.includes('--no-web');
const isCheck = args.includes('--check');
const children = [];
let stopping = false;

/** Starts a program itself and not through npx or npm, so that stopping this script stops it too. */
function run(name, folder, file, options, settings = {}) {
  const cwd = path.join(root, folder);
  const child = spawn(process.execPath, [path.join(cwd, 'node_modules', file), ...options], { cwd, stdio: 'inherit', ...settings });
  children.push(child);
  child.on('exit', (code) => {
    if (!stopping) {
      console.error(`\n${name} stopped (${code}).`);
      stop(1);
    }
  });
}

function stop(code) {
  if (stopping) {
    return;
  }
  stopping = true;
  children.forEach((child) => child.exitCode === null && child.kill('SIGINT'));
  // The emulators need a moment to shut Java down.
  setTimeout(() => process.exit(code), 4000);
}

/** Functions report ready last, so a call that reaches one proves the rest. */
async function isBackendUp() {
  const answer = await fetch('http://127.0.0.1:5001/demo-app/me-central1/getLeaderboard', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"data":{}}',
  });
  return (await answer.json()).error?.status === 'UNAUTHENTICATED';
}

/** The page is held back until everything is compiled. */
const isWebsiteUp = async () => (await fetch('http://localhost:3000/')).ok;

/** Without a time limit: the first start downloads 200 MB. A program that stops by itself ends the waiting, see run(). */
async function waitFor(isUp, afterAMinute) {
  for (let seconds = 0; !stopping && !(await isUp().catch(() => false)); seconds += 1) {
    if (seconds === 60) {
      console.log(afterAMinute);
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  // Ctrl+C while waiting: the programs are stopping, and nothing may start after them.
  return stopping ? new Promise(() => {}) : undefined;
}

/** For a phone, the emulators must listen on the network and not only on this computer. */
function emulatorConfig() {
  if (!host) {
    return 'firebase.json';
  }
  const config = JSON.parse(fs.readFileSync(path.join(root, 'firebase.json'), 'utf8'));
  ['auth', 'firestore', 'functions', 'storage'].forEach((name) => (config.emulators[name].host = '0.0.0.0'));
  fs.writeFileSync(path.join(root, '.firebase.lan.json'), JSON.stringify(config, null, 2));
  return '.firebase.lan.json';
}

/** What someone sees first: the page, its script, and something in the list. */
async function look() {
  const page = await (await fetch('http://localhost:3000/home')).text();
  const script = /<script[^>]+src="?([^"\s>]+)/.exec(page)?.[1];
  if (!script || !(await fetch(new URL(script, 'http://localhost:3000/'))).ok) throw new Error('The page has no working script.');
  const items = await (await fetch('http://127.0.0.1:8080/v1/projects/demo-app/databases/(default)/documents/discoverableItems?pageSize=5')).json();
  if (!items.documents?.length) throw new Error('The sample data is not there.');
}

async function main() {
  if (spawnSync('node', ['scripts/check-setup.cjs'], { cwd: root, stdio: 'inherit' }).status !== 0) {
    process.exit(1);
  }
  const busy = await busyPorts([...(withWeb ? [3000] : []), 4000, ...PORTS]);
  if (busy.length > 0) {
    throw new Error(`Another program uses port ${busy.join(', ')}. Stop it and try again.`);
  }

  spawnSync('node', ['scripts/set-env.cjs', 'local', ...(host ? ['--host', host] : [])], { cwd: root, stdio: 'inherit' });
  run('The backend', '.', 'firebase-tools/lib/bin/firebase.js', ['emulators:start', '--only', 'auth,firestore,functions,storage', '--project', 'demo-app', '--config', emulatorConfig()], { env });
  await waitFor(isBackendUp, '\nStill starting. The first time, this downloads the emulators, about 200 MB.\n');
  if (spawnSync('node', ['scripts/seed-local.cjs'], { cwd: root, stdio: 'inherit' }).status !== 0) {
    throw new Error('The sample data could not be loaded.');
  }
  if (withWeb) {
    run('The website', 'mobile', 'webpack/bin/webpack.js', ['serve', '--config', 'webpack.config.js', '--mode', 'development', ...(host ? ['--host', '0.0.0.0'] : [])]);
  }
  if (withWeb) {
    await waitFor(isWebsiteUp, '\nThe website is still being compiled.\n');
  }
  if (isCheck) {
    await look();
    console.log('\nThe start works.');
    stop(0);
    return;
  }
  console.log(`
Ready.${withWeb ? ' Open http://localhost:3000' : ''}
Sign in as member@example.test with the password local-only. docs/START_HERE.md, part 2, has the others.
Press Ctrl+C to stop.
`);
}

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
main().catch((error) => {
  console.error(error.message);
  stop(1);
});
