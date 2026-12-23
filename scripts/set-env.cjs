#!/usr/bin/env node
/**
 * Chooses which Firebase project the app talks to.
 *
 *   npm run env -- local                        emulators on this computer
 *   npm run env -- local --host 192.168.1.20    emulators, from a phone on the same Wi-Fi
 *   npm run env -- staging | production
 *
 * Copies mobile/env/<name>.json into mobile/src/config/env.generated.json, which is not committed.
 * Works the same for iOS, Android and web, and needs no native module.
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const envDir = path.join(root, 'mobile', 'env');
const output = path.join(root, 'mobile', 'src', 'config', 'env.generated.json');

function placeholders(value, trail = []) {
  if (value === 'TODO') {
    return [trail.join('.')];
  }
  return value && typeof value === 'object'
    ? Object.entries(value).flatMap(([key, inner]) => placeholders(inner, [...trail, key]))
    : [];
}

/** Which code this is, so that a crash report says what to look at. */
function describeRelease() {
  const { version } = JSON.parse(fs.readFileSync(path.join(root, 'mobile', 'package.json'), 'utf8'));
  const git = (...options) => spawnSync('git', options, { cwd: root, encoding: 'utf8' }).stdout?.trim() ?? '';
  const commit = git('rev-parse', '--short', 'HEAD') || 'unknown';
  return `${version}+${commit}${git('status', '--porcelain') ? '.changed' : ''}`;
}

function main(argv) {
  const names = fs.readdirSync(envDir).map((file) => path.basename(file, '.json')).sort();
  const name = argv[0];
  if (!names.includes(name)) {
    throw new Error(`Choose one of: ${names.join(', ')}\nExample: npm run env -- local`);
  }

  const env = JSON.parse(fs.readFileSync(path.join(envDir, `${name}.json`), 'utf8'));
  const missing = placeholders(env);
  if (missing.length > 0) {
    throw new Error(
      `mobile/env/${name}.json is not filled in yet: ${missing.join(', ')}\n` +
        'Create the Firebase project first. docs/START_HERE.md, "Staging and production", has the steps.'
    );
  }

  const hostFlag = argv.indexOf('--host');
  if (hostFlag !== -1) {
    if (env.emulatorHost === null) {
      throw new Error('--host only applies to the emulators.');
    }
    env.emulatorHost = argv[hostFlag + 1];
  }

  fs.writeFileSync(output, `${JSON.stringify({ name, release: describeRelease(), ...env }, null, 2)}\n`);
  console.log(`The app now uses "${name}" (${env.firebase.projectId}${env.emulatorHost ? `, emulators on ${env.emulatorHost}` : ''}).`);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
