#!/usr/bin/env node
/**
 * Runs the tests that need the backend, each file in its own fresh emulators. The emulators keep a
 * process alive for every function that was called, and all files together would need too much memory.
 *
 *   npm run test:backend                        every tests/*.emulator.test.cjs
 *   npm run test:backend -- photos              one file
 *   npm run test:backend -- api slot            in one file, the tests with "slot" in their name
 *   npm run test:backend -- api slot --logs     the same, and what the functions logged
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { PORTS, busyPorts, env } = require('./emulators.cjs');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const [name, words] = args.filter((arg) => !arg.startsWith('--'));

function chosenFiles() {
  const backend = fs.readdirSync(path.join(root, 'tests')).filter((file) => file.endsWith('.emulator.test.cjs'));
  if (!name) {
    return backend;
  }
  const file = [`${name}.emulator.test.cjs`, `${name}.test.cjs`].find((option) => fs.existsSync(path.join(root, 'tests', option)));
  if (!file) {
    throw new Error(`There is no "${name}". Choose one of: ${backend.map((option) => option.split('.')[0]).join(', ')}.`);
  }
  return [file];
}

function run(file) {
  const command = ['node --test --test-reporter=spec', ...(words ? [`--test-name-pattern=${JSON.stringify(words)}`] : []), `tests/${file}`].join(' ');
  const options = ['emulators:exec', '--project', 'demo-app', '--only', 'auth,firestore,functions,storage'];
  const quiet = args.includes('--logs') ? [] : ['--log-verbosity', 'SILENT'];
  const firebase = path.join(root, 'node_modules/firebase-tools/lib/bin/firebase.js');
  return spawnSync(process.execPath, [firebase, ...options, ...quiet, command], { cwd: root, stdio: 'inherit', env }).status === 0;
}

async function main() {
  const files = chosenFiles();
  const busy = await busyPorts(PORTS);
  if (busy.length > 0) {
    throw new Error(`Another program uses port ${busy.join(', ')}. If it is "npm run local", stop it first.`);
  }
  const failed = files.filter((file) => {
    console.log(`\n== ${file}`);
    return !run(file);
  });
  if (failed.length > 0) {
    throw new Error(`\nFailed: ${failed.join(', ')}. To see what the functions logged, run one file with --logs.`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
